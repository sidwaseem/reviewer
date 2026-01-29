# Quick Start Guide

## 🚀 Get Started in 5 Minutes

### Step 1: Install Dependencies

```bash
cd c:\Users\admin\projects\ai-service
pip install -r requirements.txt
```

### Step 2: Set Up Environment

Create a `.env` file:

```bash
# Minimum required configuration
DATABASE_URL=postgresql+asyncpg://postgres:password@localhost:5432/cv_analyzer
OPENAI_API_KEY=sk-your-openai-api-key-here
```

### Step 3: Set Up Database

Make sure PostgreSQL is running, then create the database:

```sql
CREATE DATABASE cv_analyzer;
```

The tables will be created automatically when you start the service.

### Step 4: Run the Service

```bash
uvicorn app.main:app --reload --port 8000
```

### Step 5: Test the API

Visit http://localhost:8000/docs to see the interactive API documentation.

## 📝 Quick Test Flow

### 1. Create a Test Job

```bash
curl -X POST "http://localhost:8000/api/jobs/create" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Senior Python Developer",
    "company": "Tech Corp",
    "description": "Looking for an experienced Python developer with FastAPI and LangChain experience.",
    "requirements": {
      "skills": ["Python", "FastAPI", "LangChain", "PostgreSQL"],
      "experience_years": 5
    },
    "location": "Remote",
    "salary_range": "$120k-$150k",
    "job_type": "full-time"
  }'
```

### 2. Upload a CV

Using the Swagger UI at http://localhost:8000/docs:

1. Go to `POST /api/cv/upload`
2. Click "Try it out"
3. Upload a PDF or DOCX resume
4. Note the `cv_id` in the response

### 3. Analyze the CV

```bash
curl -X POST "http://localhost:8000/api/cv/analyze/1"
```

You'll get:

- ✅ Professional summary
- ✅ Extracted personal info
- ✅ Skills categorized (technical, soft, tools, languages)
- ✅ Work experience and education
- ✅ ATS score with breakdown
- ✅ Improvement suggestions

### 4. Find Matching Jobs

```bash
curl -X POST "http://localhost:8000/api/cv/match/1"
```

Returns:

- Top matching jobs
- Match scores (0-1)
- AI-generated explanations

### 5. Get Recommendations

```bash
curl -X POST "http://localhost:8000/api/cv/recommendations/1"
```

Provides:

- CV improvement tips
- Skill gaps to address
- Learning path suggestions
- Career progression ideas

## 🔧 Troubleshooting

### Issue: "OPENAI_API_KEY is not set"

**Solution**: Make sure your `.env` file exists and contains a valid OpenAI API key.

### Issue: Database connection error

**Solution**:

1. Verify PostgreSQL is running
2. Check DATABASE_URL in `.env`
3. Ensure database `cv_analyzer` exists

### Issue: "Error extracting text from PDF"

**Solution**: Ensure the PDF is not password-protected or corrupted.

### Issue: Import errors

**Solution**: Make sure all dependencies are installed:

```bash
pip install -r requirements.txt
```

## 💡 Tips

1. **Use gemini-3-flash-preview for development** - It's faster and cheaper than GPT-4
2. **Monitor token usage** - Check OpenAI dashboard to track costs
3. **Start with small CVs** - Test with 1-2 page resumes first
4. **Check logs** - The service prints helpful debug information

## 📚 Next Steps

- Read the full [README.md](README.md) for detailed documentation
- Check [architecture.md](../../.gemini/antigravity/brain/28a9ab28-ca38-4eb2-bfa1-b10b533dc8b5/architecture.md) for system design
- Review [implementation_plan.md](../../.gemini/antigravity/brain/28a9ab28-ca38-4eb2-bfa1-b10b533dc8b5/implementation_plan.md) for technical details

## 🎯 What's Implemented

✅ CV upload and parsing (PDF/DOCX)  
✅ LangChain-based information extraction  
✅ ATS scoring with detailed breakdown  
✅ Semantic job matching with FAISS  
✅ Personalized career recommendations  
✅ Job CRUD operations  
✅ Async database operations  
✅ Complete API documentation

## 🚀 Production Checklist

Before deploying to production:

- [ ] Set strong database credentials
- [ ] Restrict CORS origins
- [ ] Set up proper logging
- [ ] Configure rate limiting
- [ ] Set up monitoring
- [ ] Use environment-specific configs
- [ ] Enable HTTPS
- [ ] Set up backup strategy
