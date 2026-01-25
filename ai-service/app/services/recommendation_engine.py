from app.services.langchain_service import langchain_service
from app.prompts.recommendation_prompts import (
    SKILL_GAP_PROMPT,
    LEARNING_PATH_PROMPT,
    CV_IMPROVEMENT_PROMPT,
    CAREER_PATH_PROMPT
)
from app.schemas.cv_schemas import Skills, ProfessionalInfo, ATSBreakdown
from typing import List, Dict, Any
import json
import logging

logger = logging.getLogger(__name__)

# Recommendation type constants (matching AnalysisType values)
class RecommendationType:
    SKILL_GAP = "skill_gap"
    LEARNING_PATH = "learning_path"
    CAREER_PATH = "career_path"
    CV_IMPROVEMENT = "cv_improvement"
    INDUSTRY_INSIGHT = "industry_insight"

class RecommendationEngine:
    """Personalized recommendation system for career development"""
    
    def __init__(self):
        self.llm_service = langchain_service
    
    async def generate_recommendations(
        self,
        summary: str,
        skills: Skills,
        professional_info: ProfessionalInfo,
        ats_score: float,
        ats_breakdown: ATSBreakdown,
        ats_suggestions: List[str]
    ) -> List[Dict[str, Any]]:
        """
        Generate comprehensive recommendations for the candidate
        Returns list of recommendations with type, title, content, priority
        """
        recommendations = []
        
        # 1. CV Improvement Recommendations
        cv_improvements = await self._generate_cv_improvements(
            summary, skills, professional_info, ats_score, ats_suggestions
        )
        recommendations.extend(cv_improvements)
        
        # 2. Skill Gap Analysis (if we have job context, otherwise general)
        skill_gaps = await self._generate_skill_gap_analysis(skills, professional_info)
        recommendations.extend(skill_gaps)
        
        # 3. Learning Path Recommendations
        learning_paths = await self._generate_learning_paths(skills, professional_info)
        recommendations.extend(learning_paths)
        
        # 4. Career Path Suggestions
        career_paths = await self._generate_career_paths(skills, professional_info)
        recommendations.extend(career_paths)
        
        # Sort by priority and return
        recommendations.sort(key=lambda x: x["priority"])
        return recommendations
    
    async def _generate_cv_improvements(
        self,
        summary: str,
        skills: Skills,
        professional_info: ProfessionalInfo,
        ats_score: float,
        ats_suggestions: List[str]
    ) -> List[Dict[str, Any]]:
        """Generate CV improvement recommendations"""
        try:
            # Prepare experience summary
            exp_summary = f"{len(professional_info.work_experience)} positions"
            if professional_info.work_experience:
                exp_summary += f", latest: {professional_info.work_experience[0].role}"
            
            chain = self.llm_service.create_chain(CV_IMPROVEMENT_PROMPT)
            result = await self.llm_service.invoke_chain(chain, {
                "summary": summary or "No summary provided",
                "skills": str(skills.dict()),
                "experience": exp_summary,
                "ats_score": f"{ats_score}/100",
                "issues": ", ".join(ats_suggestions[:3]) if ats_suggestions else "None"
            })
            
            suggestions = self._parse_json_response(result)
            
            if not suggestions or not isinstance(suggestions, list):
                return []
            
            recommendations = []
            for idx, suggestion in enumerate(suggestions[:3]):  # Top 3
                recommendations.append({
                    "recommendation_type": RecommendationType.CV_IMPROVEMENT,
                    "title": f"CV Improvement: {suggestion.get('category', 'General').title()}",
                    "content": suggestion.get('suggestion', ''),
                    "priority": suggestion.get('priority', 2),
                    "metadata": {
                        "category": suggestion.get('category'),
                        "example": suggestion.get('example')
                    }
                })
            
            return recommendations
        except Exception as e:
            logger.error(f"Error generating CV improvements: {str(e)}")
            return []
    
    async def _generate_skill_gap_analysis(
        self,
        skills: Skills,
        professional_info: ProfessionalInfo
    ) -> List[Dict[str, Any]]:
        """Analyze skill gaps for career advancement"""
        try:
            # Infer target role from current experience
            current_role = "Professional"
            if professional_info.work_experience:
                current_role = professional_info.work_experience[0].role
            
            # Generic skill gap analysis
            all_skills = ", ".join(skills.technical + skills.soft)
            
            chain = self.llm_service.create_chain(SKILL_GAP_PROMPT)
            result = await self.llm_service.invoke_chain(chain, {
                "candidate_skills": all_skills or "No skills listed",
                "job_requirements": f"Advanced {current_role} or Senior-level position"
            })
            
            gap_analysis = self._parse_json_response(result)
            
            if not gap_analysis:
                return []
            
            recommendations = []
            missing_skills = gap_analysis.get('missing_skills', [])
            
            if missing_skills:
                recommendations.append({
                    "recommendation_type": RecommendationType.SKILL_GAP,
                    "title": "Skills to Develop for Career Growth",
                    "content": f"Consider developing these skills: {', '.join(missing_skills[:5])}. " + 
                              (gap_analysis.get('recommendations', [''])[0] if gap_analysis.get('recommendations') else ''),
                    "priority": 1,
                    "metadata": {
                        "missing_skills": missing_skills,
                        "skills_to_improve": gap_analysis.get('skills_to_improve', [])
                    }
                })
            
            return recommendations
        except Exception as e:
            logger.error(f"Error generating skill gap analysis: {str(e)}")
            return []
    
    async def _generate_learning_paths(
        self,
        skills: Skills,
        professional_info: ProfessionalInfo
    ) -> List[Dict[str, Any]]:
        """Generate personalized learning path recommendations"""
        try:
            # Prepare context
            all_skills = ", ".join(skills.technical[:10])  # Top 10 skills
            experience = "Entry-level"
            if len(professional_info.work_experience) > 3:
                experience = "Senior"
            elif len(professional_info.work_experience) > 1:
                experience = "Mid-level"
            
            chain = self.llm_service.create_chain(LEARNING_PATH_PROMPT)
            result = await self.llm_service.invoke_chain(chain, {
                "skills": all_skills or "General professional skills",
                "experience": experience,
                "career_goals": "Career advancement and skill development"
            })
            
            learning_paths = self._parse_json_response(result)
            
            if not learning_paths or not isinstance(learning_paths, list):
                return []
            
            recommendations = []
            for path in learning_paths[:2]:  # Top 2
                recommendations.append({
                    "recommendation_type": RecommendationType.LEARNING_PATH,
                    "title": path.get('title', 'Learning Recommendation'),
                    "content": path.get('description', ''),
                    "priority": path.get('priority', 2),
                    "metadata": {
                        "type": path.get('type'),
                        "resources": path.get('resources', [])
                    }
                })
            
            return recommendations
        except Exception as e:
            logger.error(f"Error generating learning paths: {str(e)}")
            return []
    
    async def _generate_career_paths(
        self,
        skills: Skills,
        professional_info: ProfessionalInfo
    ) -> List[Dict[str, Any]]:
        """Generate career path suggestions"""
        try:
            current_role = "Professional"
            industry = "Technology"
            experience_level = "Entry-level"
            
            if professional_info.work_experience:
                current_role = professional_info.work_experience[0].role
                experience_level = "Senior" if len(professional_info.work_experience) > 3 else "Mid-level"
            
            all_skills = ", ".join(skills.technical[:8])
            
            chain = self.llm_service.create_chain(CAREER_PATH_PROMPT)
            result = await self.llm_service.invoke_chain(chain, {
                "current_role": current_role,
                "experience_level": experience_level,
                "skills": all_skills or "General skills",
                "industry": industry
            })
            
            career_paths = self._parse_json_response(result)
            
            if not career_paths or not isinstance(career_paths, list):
                return []
            
            recommendations = []
            for path in career_paths[:2]:  # Top 2
                recommendations.append({
                    "recommendation_type": RecommendationType.CAREER_PATH,
                    "title": f"Career Path: {path.get('role', 'Next Role')}",
                    "content": f"{path.get('rationale', '')} Timeline: {path.get('timeline', 'TBD')}",
                    "priority": 2,
                    "metadata": {
                        "role": path.get('role'),
                        "timeline": path.get('timeline'),
                        "required_skills": path.get('required_skills', []),
                        "steps": path.get('steps_to_achieve', [])
                    }
                })
            
            return recommendations
        except Exception as e:
            logger.error(f"Error generating career paths: {str(e)}")
            return []
    
    def _parse_json_response(self, response: str) -> Any:
        """Parse JSON from LLM response"""
        try:
            response = response.strip()
            if response.startswith("```"):
                lines = response.split("\n")
                response = "\n".join(lines[1:-1]) if len(lines) > 2 else response
                response = response.replace("```json", "").replace("```", "")
            
            return json.loads(response.strip())
        except json.JSONDecodeError as e:
            logger.error(f"JSON parse error: {str(e)}")
            return None

# Global instance
recommendation_engine = RecommendationEngine()
