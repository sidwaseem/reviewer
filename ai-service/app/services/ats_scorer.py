from app.schemas.cv_schemas import Skills, ProfessionalInfo, ATSBreakdown
from app.core.config import settings
from typing import List, Tuple
import re

class ATSScorer:
    """ATS (Applicant Tracking System) scoring engine"""
    
    def __init__(self):
        self.keyword_weight = settings.ATS_KEYWORD_WEIGHT
        self.format_weight = settings.ATS_FORMAT_WEIGHT
        self.completeness_weight = settings.ATS_COMPLETENESS_WEIGHT
        self.experience_weight = settings.ATS_EXPERIENCE_WEIGHT
        self.skills_weight = settings.ATS_SKILLS_WEIGHT
    
    def calculate_ats_score(
        self,
        cv_text: str,
        skills: Skills,
        professional_info: ProfessionalInfo,
        summary: str
    ) -> Tuple[float, ATSBreakdown, List[str]]:
        """
        Calculate comprehensive ATS score
        Returns: (overall_score, breakdown, suggestions)
        """
        # Calculate individual scores
        keyword_score = self._calculate_keyword_score(cv_text, skills)
        format_score = self._calculate_format_score(cv_text)
        completeness_score = self._calculate_completeness_score(skills, professional_info, summary)
        experience_score = self._calculate_experience_score(professional_info)
        skills_score = self._calculate_skills_score(skills)
        
        # Calculate weighted overall score
        overall_score = (
            keyword_score * self.keyword_weight +
            format_score * self.format_weight +
            completeness_score * self.completeness_weight +
            experience_score * self.experience_weight +
            skills_score * self.skills_weight
        ) * 100  # Convert to 0-100 scale
        
        # Create breakdown
        breakdown = ATSBreakdown(
            keyword_score=keyword_score,
            format_score=format_score,
            completeness_score=completeness_score,
            experience_score=experience_score,
            skills_score=skills_score
        )
        
        # Generate suggestions
        suggestions = self._generate_suggestions(
            keyword_score, format_score, completeness_score, 
            experience_score, skills_score, skills, professional_info
        )
        
        return round(overall_score, 2), breakdown, suggestions
    
    def _calculate_keyword_score(self, cv_text: str, skills: Skills) -> float:
        """Calculate keyword density and relevance score"""
        # Common ATS keywords
        action_verbs = [
            'achieved', 'improved', 'developed', 'managed', 'led', 'created',
            'implemented', 'designed', 'optimized', 'increased', 'reduced'
        ]
        
        cv_lower = cv_text.lower()
        keyword_count = sum(1 for verb in action_verbs if verb in cv_lower)
        
        # Score based on action verbs and skills mentioned
        total_skills = len(skills.technical) + len(skills.soft) + len(skills.tools)
        
        # Normalize scores
        verb_score = min(keyword_count / 10, 1.0)  # Expect at least 10 action verbs
        skills_mention_score = min(total_skills / 15, 1.0)  # Expect at least 15 skills
        
        return (verb_score + skills_mention_score) / 2
    
    def _calculate_format_score(self, cv_text: str) -> float:
        """Evaluate CV format and structure"""
        score = 0.0
        
        # Check for common sections
        sections = ['experience', 'education', 'skills', 'summary', 'objective']
        cv_lower = cv_text.lower()
        sections_found = sum(1 for section in sections if section in cv_lower)
        score += min(sections_found / len(sections), 1.0) * 0.4
        
        # Check for contact information patterns
        has_email = bool(re.search(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b', cv_text))
        has_phone = bool(re.search(r'\b\d{3}[-.]?\d{3}[-.]?\d{4}\b', cv_text))
        score += (0.3 if has_email else 0) + (0.3 if has_phone else 0)
        
        return min(score, 1.0)
    
    def _calculate_completeness_score(
        self, 
        skills: Skills, 
        professional_info: ProfessionalInfo,
        summary: str
    ) -> float:
        """Evaluate completeness of CV sections"""
        score = 0.0
        
        # Check if key sections are present and populated
        if summary and len(summary) > 50:
            score += 0.2
        
        if skills.technical or skills.soft:
            score += 0.2
        
        if professional_info.work_experience:
            score += 0.3
        
        if professional_info.education:
            score += 0.2
        
        if professional_info.certifications or professional_info.projects:
            score += 0.1
        
        return min(score, 1.0)
    
    def _calculate_experience_score(self, professional_info: ProfessionalInfo) -> float:
        """Evaluate work experience quality and relevance"""
        if not professional_info.work_experience:
            return 0.3  # Minimum score for entry-level
        
        score = 0.0
        
        # Number of positions
        num_positions = len(professional_info.work_experience)
        score += min(num_positions / 4, 0.4)  # Up to 4 positions
        
        # Check for achievements in experience
        total_achievements = sum(
            len(exp.achievements) for exp in professional_info.work_experience
        )
        score += min(total_achievements / 10, 0.3)  # Expect achievements
        
        # Check for technologies mentioned
        total_technologies = sum(
            len(exp.technologies) for exp in professional_info.work_experience
        )
        score += min(total_technologies / 8, 0.3)
        
        return min(score, 1.0)
    
    def _calculate_skills_score(self, skills: Skills) -> float:
        """Evaluate skills section quality"""
        total_skills = (
            len(skills.technical) + 
            len(skills.soft) + 
            len(skills.tools) + 
            len(skills.languages)
        )
        
        # Expect at least 15 total skills for a good score
        score = min(total_skills / 15, 1.0)
        
        # Bonus for having diverse skill categories
        categories_filled = sum([
            bool(skills.technical),
            bool(skills.soft),
            bool(skills.tools),
            bool(skills.languages)
        ])
        
        diversity_bonus = categories_filled / 4 * 0.2
        
        return min(score + diversity_bonus, 1.0)
    
    def _generate_suggestions(
        self,
        keyword_score: float,
        format_score: float,
        completeness_score: float,
        experience_score: float,
        skills_score: float,
        skills: Skills,
        professional_info: ProfessionalInfo
    ) -> List[str]:
        """Generate actionable suggestions to improve ATS score"""
        suggestions = []
        
        if keyword_score < 0.7:
            suggestions.append(
                "Add more action verbs (achieved, improved, developed, managed, led) to describe your accomplishments"
            )
        
        if format_score < 0.7:
            suggestions.append(
                "Ensure your CV has clear sections: Summary, Experience, Education, and Skills"
            )
            suggestions.append(
                "Include complete contact information (email and phone number)"
            )
        
        if completeness_score < 0.7:
            if not professional_info.certifications:
                suggestions.append(
                    "Add relevant certifications to strengthen your profile"
                )
            if not professional_info.projects:
                suggestions.append(
                    "Include notable projects to showcase your practical experience"
                )
        
        if experience_score < 0.7:
            suggestions.append(
                "Quantify your achievements with specific metrics and results"
            )
            suggestions.append(
                "List technologies and tools used in each role"
            )
        
        if skills_score < 0.7:
            suggestions.append(
                "Expand your skills section to include more technical and soft skills"
            )
            if not skills.soft:
                suggestions.append(
                    "Add soft skills (leadership, communication, problem-solving, etc.)"
                )
        
        if not suggestions:
            suggestions.append(
                "Your CV has a strong ATS score! Consider tailoring it for specific job descriptions."
            )
        
        return suggestions

# Global instance
ats_scorer = ATSScorer()
