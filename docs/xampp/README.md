# XAMPP Setup For Front-End On Port 8080 And Admin On Port 9000

This guide is a generic deployment pack for a Windows machine running XAMPP. It does not assume any specific framework codebase.

It is designed for this target setup:

- Front-end site runs on `http://localhost:8080`
- Admin site runs on `http://localhost:9000`
- Front-end asset paths are relative, which is good for portability
- Apache in XAMPP serves both apps

This guide also includes `.htaccess` setup for SPA routing when needed. You mentioned `.htacss`; the correct Apache filename is `.htaccess`.

## Included Files

Use these sample files from this folder:

- `httpd-front-end-8080.conf.example`
- `httpd-admin-9000.conf.example`
- `.htaccess.frontend.example`
- `.htaccess.admin.example`

## Assumed Windows Folder Layout

Adjust these paths to match the Windows machine:

```text
C:\xampp\
C:\xampp\htdocs\my-project\
C:\xampp\htdocs\my-project\frontend\
C:\xampp\htdocs\my-project\admin\
```

Recommended final structure:

```text
C:\xampp\htdocs\my-project\
  frontend\
    index.html
    assets\
    .htaccess
  admin\
    index.html
    assets\
    .htaccess
```

If your build output uses another folder name such as `dist`, `build`, or `public`, point Apache `DocumentRoot` to that folder instead.

## Step 1: Copy Project Files To The Windows Machine

Copy the built or deployable files to the Windows machine, for example:

```text
C:\xampp\htdocs\my-project\frontend
C:\xampp\htdocs\my-project\admin
```

Important:

- The `frontend` folder should contain the actual app entry file such as `index.html`
- The `admin` folder should also contain its own `index.html`
- If the framework outputs to `dist` or `build`, use that output directory as the Apache root instead of the source folder

## Step 2: Update Apache Main Config

Open:

```text
C:\xampp\apache\conf\httpd.conf
```

Make sure these Apache modules are enabled by removing `#` if present:

```apache
LoadModule rewrite_module modules/mod_rewrite.so
LoadModule headers_module modules/mod_headers.so
LoadModule proxy_module modules/mod_proxy.so
LoadModule proxy_http_module modules/mod_proxy_http.so
LoadModule vhost_alias_module modules/mod_vhost_alias.so
```

For static front-end/admin hosting, `mod_rewrite` is the most important one. `proxy` modules are only needed if later you decide to reverse proxy a dev server instead of serving built files directly.

Add these listeners if they do not already exist:

```apache
Listen 8080
Listen 9000
```

At the end of `httpd.conf`, add these includes:

```apache
Include conf/extra/httpd-front-end-8080.conf
Include conf/extra/httpd-admin-9000.conf
```

## Step 3: Add The Front-End Virtual Host

Copy the contents of `httpd-front-end-8080.conf.example` into:

```text
C:\xampp\apache\conf\extra\httpd-front-end-8080.conf
```

Then replace this placeholder path:

```text
C:/xampp/htdocs/my-project/frontend
```

with your actual Windows path. Use forward slashes in Apache config.

Examples:

```text
C:/xampp/htdocs/my-project/frontend
C:/xampp/htdocs/my-project/frontend/dist
C:/xampp/htdocs/client-app/build
```

## Step 4: Add The Admin Virtual Host

Copy the contents of `httpd-admin-9000.conf.example` into:

```text
C:\xampp\apache\conf\extra\httpd-admin-9000.conf
```

Replace this placeholder path:

```text
C:/xampp/htdocs/my-project/admin
```

with the real admin app path.

## Step 5: Add `.htaccess` Files If The Apps Use Client-Side Routing

Use `.htaccess` if either app is a SPA with routes like:

- `/dashboard`
- `/users/15`
- `/settings/profile`

Without rewrite rules, Apache will look for a real folder or file and return `404` on refresh or direct access.

### Front-End `.htaccess`

Copy `.htaccess.frontend.example` to:

```text
C:\xampp\htdocs\my-project\frontend\.htaccess
```

Or, if your front-end build output is in `dist`:

```text
C:\xampp\htdocs\my-project\frontend\dist\.htaccess
```

### Admin `.htaccess`

Copy `.htaccess.admin.example` to:

```text
C:\xampp\htdocs\my-project\admin\.htaccess
```

Or to the admin build output root.

## Step 6: Why Relative Paths Help Here

Since your front-end uses relative paths, that usually avoids base-path issues for static assets such as:

- `./assets/app.js`
- `assets/style.css`
- `images/logo.png`

That means the app is generally easier to move between:

- `http://localhost:8080`
- another port
- another folder
- another host

This is especially helpful when serving through Apache instead of a framework dev server.

## Step 7: When You May Need To Change The Build Configuration Anyway

Relative asset paths help, but you may still need a build change if:

1. The app generates absolute asset URLs like `/assets/app.js`
2. The router expects a fixed basename
3. API URLs are hardcoded to a different host or port
4. The admin app expects to live under `/admin` on the same port, while you are actually hosting it on `:9000`

If the browser page loads but CSS or JS returns `404`, check whether the generated HTML uses:

```text
/assets/...
```

instead of:

```text
./assets/...
assets/...
```

## Step 8: Separate Port vs `/admin` Path

There are two common meanings of "admin":

1. Admin is a separate app on its own port:
   - `http://localhost:9000`
2. Admin is served as a path under the main site:
   - `http://localhost:8080/admin`

This guide is built for the first model because you requested front-end on `8080` and admin on `9000`.

If you really want the admin URL to be `http://localhost:8080/admin`, then the Apache setup changes. In that case:

- only one public port is needed
- Apache aliasing or rewrite rules must map `/admin`
- the admin app may need its own basename

## Step 9: Restart Apache

After saving all files:

1. Open XAMPP Control Panel
2. Stop Apache
3. Start Apache again

If Apache does not start:

- check for another service already using `8080` or `9000`
- review syntax in `httpd.conf`
- review the included `conf/extra/*.conf` files
- check Apache error log:

```text
C:\xampp\apache\logs\error.log
```

## Step 10: Test URLs

Open:

```text
http://localhost:8080
http://localhost:9000
```

Then test refresh on a deep route if the app is a SPA:

```text
http://localhost:8080/some/page
http://localhost:9000/users
```

If deep-link refresh works, the rewrite rules are correct.

## Recommended Apache Permissions Block

Both virtual host configs already include a matching directory block like this:

```apache
<Directory "C:/xampp/htdocs/my-project/frontend">
    Options Indexes FollowSymLinks
    AllowOverride All
    Require all granted
</Directory>
```

`AllowOverride All` is required if you want Apache to honor `.htaccess`.

## Common Problems And Fixes

### 1. Apache starts, but `localhost:8080` shows directory listing

Cause:

- `DocumentRoot` points to the wrong folder
- `index.html` is not inside that folder

Fix:

- point `DocumentRoot` to the actual build output folder

### 2. Homepage loads, but refresh on a route gives `404`

Cause:

- missing or ignored `.htaccess`
- `mod_rewrite` disabled
- `AllowOverride All` missing

Fix:

- enable `mod_rewrite`
- set `AllowOverride All`
- add the provided `.htaccess`

### 3. CSS and JS return `404`

Cause:

- generated asset paths are absolute, not relative
- wrong build output folder is being served

Fix:

- confirm the correct folder is used
- inspect page source in browser
- make sure asset URLs match the deployed structure

### 4. Apache fails to start after adding ports

Cause:

- port conflict

Fix:

- test another port such as `8081` or `9001`
- update the `Listen` lines and virtual host ports consistently

### 5. Admin app works on `9000`, but app code still redirects to `/admin`

Cause:

- admin app was built assuming path-based hosting

Fix:

- change router basename or app config in the admin project build

## Optional: Hosts File Setup For Friendly Names

If you prefer named hosts, add this to Windows hosts file:

```text
C:\Windows\System32\drivers\etc\hosts
```

Example:

```text
127.0.0.1 frontend.local
127.0.0.1 admin.local
```

Then update the vhost files:

```apache
ServerName frontend.local
ServerName admin.local
```

And access:

```text
http://frontend.local:8080
http://admin.local:9000
```

This step is optional.

## Final Checklist

- `httpd.conf` includes `Listen 8080`
- `httpd.conf` includes `Listen 9000`
- `mod_rewrite` is enabled
- both extra config files are included
- `DocumentRoot` values point to the real deployed folders
- `AllowOverride All` is enabled
- `.htaccess` is placed in the correct deployed root folder
- Apache restarts successfully
- deep-link refresh works for both apps

## Files To Copy To The Windows XAMPP Machine

From this docs folder, copy these contents into the matching Windows locations:

- `httpd-front-end-8080.conf.example` -> `C:\xampp\apache\conf\extra\httpd-front-end-8080.conf`
- `httpd-admin-9000.conf.example` -> `C:\xampp\apache\conf\extra\httpd-admin-9000.conf`
- `.htaccess.frontend.example` -> front-end deployed root as `.htaccess`
- `.htaccess.admin.example` -> admin deployed root as `.htaccess`

Update paths before restarting Apache.
