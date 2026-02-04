import PyPDF2
from docx import Document
from pathlib import Path
from typing import Optional, Dict, List, Tuple
import re

# Maximum characters to send to LLM (local LLMs struggle with very long text)
MAX_CV_LENGTH = 6000
# Truncation with overlap for context preservation
CHUNK_OVERLAP = 200


class DocumentProcessor:
    """Utility class for processing CV documents (PDF, DOCX)"""
    
    @staticmethod
    def extract_text_from_pdf(file_path: str) -> str:
        """Extract text from PDF file"""
        try:
            text = ""
            with open(file_path, 'rb') as file:
                pdf_reader = PyPDF2.PdfReader(file)
                for page in pdf_reader.pages:
                    page_text = page.extract_text()
                    if page_text:
                        text += page_text + "\n"
            return text.strip()
        except Exception as e:
            raise Exception(f"Error extracting text from PDF: {str(e)}")
    
    @staticmethod
    def extract_text_from_docx(file_path: str) -> str:
        """Extract text from DOCX file"""
        try:
            doc = Document(file_path)
            text = []
            
            # Extract text from paragraphs
            for paragraph in doc.paragraphs:
                if paragraph.text.strip():
                    text.append(paragraph.text)
            
            # Extract text from tables
            for table in doc.tables:
                for row in table.rows:
                    for cell in row.cells:
                        if cell.text.strip():
                            text.append(cell.text)
            
            return "\n".join(text).strip()
        except Exception as e:
            raise Exception(f"Error extracting text from DOCX: {str(e)}")
    
    @staticmethod
    def extract_text(file_path: str) -> str:
        """Extract text from document based on file extension"""
        path = Path(file_path)
        extension = path.suffix.lower()
        
        if extension == '.pdf':
            return DocumentProcessor.extract_text_from_pdf(file_path)
        elif extension in ['.docx', '.doc']:
            return DocumentProcessor.extract_text_from_docx(file_path)
        else:
            raise ValueError(f"Unsupported file format: {extension}")
    
    @staticmethod
    def clean_text(text: str) -> str:
        """Clean and normalize extracted text"""
        # Remove excessive whitespace
        text = re.sub(r'\s+', ' ', text)
        
        # Remove special characters but keep basic punctuation
        text = re.sub(r'[^\w\s\.,;:\-\(\)@#\+\n]', '', text)
        
        # Normalize line breaks
        text = re.sub(r'\n+', '\n', text)
        
        return text.strip()
    
    @staticmethod
    def validate_file(file_path: str, max_size_mb: int = 10) -> tuple[bool, Optional[str]]:
        """Validate file exists, has correct extension, and size"""
        path = Path(file_path)

        # Check if file exists
        if not path.exists():
            return False, "File does not exist"

        # Check file extension
        if path.suffix.lower() not in ['.pdf', '.docx', '.doc']:
            return False, f"Unsupported file format: {path.suffix}"

        # Check file size
        file_size_mb = path.stat().st_size / (1024 * 1024)
        if file_size_mb > max_size_mb:
            return False, f"File size ({file_size_mb:.2f}MB) exceeds maximum allowed size ({max_size_mb}MB)"

        return True, None

    @staticmethod
    def truncate_text(text: str, max_length: int = MAX_CV_LENGTH) -> str:
        """
        Intelligently truncate CV text to fit within LLM context limits.
        Preserves important sections (contact info at start, skills sections).
        """
        if len(text) <= max_length:
            return text

        # Try to find natural break points
        # Keep first part (usually contact info) and try to include key sections
        first_part_length = max_length // 3

        # Find section headers to preserve important content
        section_patterns = [
            r'(?i)(skills|technical skills|core competencies)',
            r'(?i)(experience|work experience|employment)',
            r'(?i)(education|academic)',
            r'(?i)(summary|profile|objective)',
        ]

        first_part = text[:first_part_length]
        remaining = text[first_part_length:]

        # Try to include skills section if found
        skills_match = re.search(r'(?i)(skills|technical skills|competencies)[:\s]*([^\n]*(?:\n(?![A-Z][a-z]+:)[^\n]*)*)', remaining)
        skills_section = ""
        if skills_match:
            skills_section = "\n\n" + skills_match.group(0)[:800]  # Limit skills section

        # Calculate remaining space
        remaining_space = max_length - len(first_part) - len(skills_section) - 50  # Buffer

        # Get middle/end content
        if remaining_space > 0:
            # Get content from after first part, excluding what we already have in skills
            middle_content = remaining[:remaining_space]
            # Try to end at a sentence or line break
            last_break = max(
                middle_content.rfind('.'),
                middle_content.rfind('\n'),
                middle_content.rfind(';')
            )
            if last_break > remaining_space * 0.7:
                middle_content = middle_content[:last_break + 1]
        else:
            middle_content = ""

        truncated = first_part + middle_content + skills_section
        return truncated.strip() + "\n\n[Content truncated for processing]"

    @staticmethod
    def extract_contact_info_regex(text: str) -> Dict[str, Optional[str]]:
        """
        Pre-extract contact information using regex (fast, no LLM needed).
        This reduces LLM workload significantly.
        """
        contact_info = {
            "email": None,
            "phone": None,
            "linkedin": None,
            "github": None,
            "location": None,
            "name": None
        }

        # Email - very reliable regex
        email_match = re.search(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b', text)
        if email_match:
            contact_info["email"] = email_match.group(0)

        # Phone - various formats
        phone_patterns = [
            r'\+?1?[-.\s]?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}',  # US format
            r'\+\d{1,3}[-.\s]?\d{2,4}[-.\s]?\d{3,4}[-.\s]?\d{3,4}',  # International
            r'\d{5}[-.\s]?\d{5,6}',  # Other formats
        ]
        for pattern in phone_patterns:
            phone_match = re.search(pattern, text)
            if phone_match:
                contact_info["phone"] = phone_match.group(0).strip()
                break

        # LinkedIn
        linkedin_match = re.search(r'linkedin\.com/in/([a-zA-Z0-9_-]+)', text, re.IGNORECASE)
        if linkedin_match:
            contact_info["linkedin"] = f"linkedin.com/in/{linkedin_match.group(1)}"

        # GitHub
        github_match = re.search(r'github\.com/([a-zA-Z0-9_-]+)', text, re.IGNORECASE)
        if github_match:
            contact_info["github"] = f"github.com/{github_match.group(1)}"

        # Name - usually first line or before email (heuristic)
        lines = text.strip().split('\n')
        if lines:
            first_line = lines[0].strip()
            # Check if first line looks like a name (2-4 words, no special chars)
            if re.match(r'^[A-Z][a-z]+(\s+[A-Z][a-z]+){1,3}$', first_line):
                contact_info["name"] = first_line

        return contact_info

    @staticmethod
    def extract_skills_regex(text: str) -> Dict[str, List[str]]:
        """
        Pre-extract obvious skills using keyword matching (fast, no LLM needed).
        Returns skills that are commonly found in CVs.
        """
        # Common technical skills to look for
        tech_skills_keywords = [
            'Python', 'JavaScript', 'TypeScript', 'Java', 'C\\+\\+', 'C#', 'Go', 'Rust', 'Ruby', 'PHP', 'Swift', 'Kotlin',
            'React', 'Angular', 'Vue', 'Node\\.js', 'Express', 'Django', 'Flask', 'FastAPI', 'Spring', 'Laravel',
            'SQL', 'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Elasticsearch', 'DynamoDB',
            'AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes', 'Terraform', 'Jenkins', 'CI/CD',
            'Git', 'Linux', 'REST', 'GraphQL', 'Microservices', 'Machine Learning', 'AI',
            'HTML', 'CSS', 'SASS', 'Tailwind', 'Bootstrap',
        ]

        found_technical = []
        for skill in tech_skills_keywords:
            if re.search(rf'\b{skill}\b', text, re.IGNORECASE):
                # Normalize the skill name
                found_technical.append(skill.replace('\\', ''))

        # Common tools
        tools_keywords = ['Git', 'Jira', 'Confluence', 'Slack', 'VS Code', 'IntelliJ', 'Postman', 'Figma']
        found_tools = []
        for tool in tools_keywords:
            if re.search(rf'\b{tool}\b', text, re.IGNORECASE):
                found_tools.append(tool)

        return {
            "technical": list(set(found_technical)),
            "tools": list(set(found_tools) - set(found_technical))  # Avoid duplicates
        }

    @staticmethod
    def get_section_text(text: str, section_name: str, max_length: int = 2000) -> str:
        """
        Extract a specific section from CV text for focused LLM processing.
        """
        # Common section header patterns
        patterns = {
            "experience": r'(?i)(work experience|professional experience|employment|experience)\s*[:\n]',
            "education": r'(?i)(education|academic|qualifications)\s*[:\n]',
            "skills": r'(?i)(skills|technical skills|core competencies|expertise)\s*[:\n]',
            "summary": r'(?i)(summary|profile|objective|about)\s*[:\n]',
            "projects": r'(?i)(projects|portfolio)\s*[:\n]',
            "certifications": r'(?i)(certifications?|licenses?|credentials?)\s*[:\n]',
        }

        pattern = patterns.get(section_name.lower())
        if not pattern:
            return ""

        match = re.search(pattern, text)
        if not match:
            return ""

        start = match.start()

        # Find end of section (next section header or end of text)
        remaining_text = text[match.end():]
        next_section = re.search(r'\n\s*[A-Z][A-Za-z\s]+[:\n]', remaining_text)

        if next_section:
            section_text = text[start:match.end() + next_section.start()]
        else:
            section_text = text[start:start + max_length]

        return section_text[:max_length]
