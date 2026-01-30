"""
Salary Negotiation Service - AI-powered salary negotiation coaching.
Provides practice scenarios, market data insights, and negotiation strategies.
"""

from typing import Any, Dict, List, Optional, Tuple
from langchain_core.prompts import ChatPromptTemplate
from dataclasses import dataclass, field
from datetime import datetime
import json
import logging
import uuid

from app.services.langchain_service import langchain_service

logger = logging.getLogger(__name__)


@dataclass
class NegotiationScenario:
    """A salary negotiation practice scenario"""
    id: str
    title: str
    situation: str
    initial_offer: float
    target_salary: float
    market_rate: float
    difficulty: str
    tips: List[str] = field(default_factory=list)


@dataclass
class NegotiationFeedback:
    """Feedback for a negotiation response"""
    score: float  # 0-100
    effectiveness: str  # WEAK, MODERATE, STRONG, EXCELLENT
    strengths: List[str]
    improvements: List[str]
    suggested_response: str
    tactics_used: List[str]


@dataclass
class OfferComparison:
    """Comparison of multiple job offers"""
    recommended_offer_id: str
    total_value_ranking: List[str]
    analysis: Dict[str, Dict[str, Any]]
    key_factors: List[str]
    recommendation_reasoning: str


class SalaryNegotiationService:
    """
    Service for salary negotiation coaching and practice.
    Provides market insights, practice scenarios, and offer comparisons.
    """

    NEGOTIATION_RESPONSE_PROMPT = """You are a salary negotiation coach evaluating a candidate's response.

SCENARIO:
{scenario}

INITIAL OFFER: ${initial_offer:,}
TARGET SALARY: ${target_salary:,}
MARKET RATE: ${market_rate:,}

EMPLOYER'S STATEMENT:
{employer_statement}

CANDIDATE'S RESPONSE:
{candidate_response}

Evaluate the response considering:
1. Did they anchor appropriately?
2. Did they justify their ask with value?
3. Did they maintain a collaborative tone?
4. Did they leave room for negotiation?
5. Did they address non-salary benefits?

Provide feedback in JSON format:
{{
  "score": <0-100>,
  "effectiveness": "<WEAK|MODERATE|STRONG|EXCELLENT>",
  "strengths": ["..."],
  "improvements": ["..."],
  "suggested_response": "...",
  "tactics_used": ["..."]
}}"""

    NEGOTIATION_COACHING_PROMPT = """You are an expert salary negotiation coach.

CANDIDATE SITUATION:
- Current/Last Salary: ${current_salary:,}
- Target Role: {target_role}
- Target Salary: ${target_salary:,}
- Location: {location}
- Years of Experience: {experience}
- Key Skills: {skills}

QUESTION/CONCERN:
{question}

Provide specific, actionable negotiation advice. Include:
1. Strategies tailored to their situation
2. Specific phrases they can use
3. Things to avoid
4. How to research and justify their target

Be encouraging but realistic. Give concrete examples.

Advice:"""

    OFFER_COMPARISON_PROMPT = """Compare these job offers and recommend the best choice.

OFFERS:
{offers_json}

CANDIDATE PRIORITIES:
{priorities}

Analyze each offer considering:
1. Base salary and bonus potential
2. Equity/stock value (if applicable)
3. Benefits (healthcare, 401k, etc.)
4. Work-life balance factors
5. Career growth potential
6. Total compensation over 4 years

Provide comparison in JSON format:
{{
  "recommended_offer_id": "...",
  "total_value_ranking": ["offer_id1", "offer_id2", ...],
  "analysis": {{
    "offer_id": {{
      "total_comp_year1": ...,
      "total_comp_4years": ...,
      "pros": ["..."],
      "cons": ["..."],
      "growth_potential": "LOW|MEDIUM|HIGH"
    }}
  }},
  "key_factors": ["..."],
  "recommendation_reasoning": "..."
}}"""

    MARKET_RATE_PROMPT = """Provide salary market data for this role.

ROLE: {role}
LOCATION: {location}
EXPERIENCE LEVEL: {experience}
SKILLS: {skills}
INDUSTRY: {industry}

Based on current market conditions, provide:
1. Salary range (low, median, high)
2. Factors that affect compensation
3. In-demand skills that command premium
4. Regional variations
5. Negotiation leverage points

Format as JSON:
{{
  "salary_range": {{
    "low": ...,
    "median": ...,
    "high": ...,
    "currency": "USD"
  }},
  "factors": ["..."],
  "premium_skills": ["..."],
  "regional_notes": "...",
  "leverage_points": ["..."],
  "market_outlook": "..."
}}

Note: Provide realistic estimates based on general market knowledge."""

    # Predefined negotiation scenarios
    PRACTICE_SCENARIOS = [
        NegotiationScenario(
            id="scenario_1",
            title="Initial Offer Below Target",
            situation="You've received an offer that's 15% below your target. The hiring manager seems enthusiastic about bringing you on board.",
            initial_offer=85000,
            target_salary=100000,
            market_rate=95000,
            difficulty="EASY",
            tips=["Express enthusiasm first", "Use market data", "Emphasize your unique value"]
        ),
        NegotiationScenario(
            id="scenario_2",
            title="The Budget Constraint",
            situation="The employer says the offer is at the top of their budget, but you know the market rate is higher.",
            initial_offer=90000,
            target_salary=105000,
            market_rate=100000,
            difficulty="MEDIUM",
            tips=["Explore non-salary benefits", "Ask about sign-on bonus", "Discuss review timeline"]
        ),
        NegotiationScenario(
            id="scenario_3",
            title="Competing Offer Leverage",
            situation="You have a competing offer that pays more. You prefer this company but need to close the gap.",
            initial_offer=95000,
            target_salary=110000,
            market_rate=105000,
            difficulty="MEDIUM",
            tips=["Be honest about the situation", "Focus on why you prefer this company", "Give them a chance to match"]
        ),
        NegotiationScenario(
            id="scenario_4",
            title="The Final Offer",
            situation="They've said this is their final offer, but it's still below your minimum acceptable salary.",
            initial_offer=88000,
            target_salary=100000,
            market_rate=95000,
            difficulty="HARD",
            tips=["Stay calm and professional", "Explore all forms of compensation", "Know your walk-away point"]
        ),
    ]

    def __init__(self):
        self.llm_service = langchain_service
        self.active_sessions: Dict[str, Dict[str, Any]] = {}

    async def start_practice_session(
        self,
        user_id: str,
        scenario_id: Optional[str] = None,
        custom_scenario: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """Start a negotiation practice session"""
        session_id = str(uuid.uuid4())[:16]

        if custom_scenario:
            scenario = NegotiationScenario(
                id=f"custom_{session_id}",
                title=custom_scenario.get("title", "Custom Scenario"),
                situation=custom_scenario.get("situation", ""),
                initial_offer=custom_scenario.get("initial_offer", 80000),
                target_salary=custom_scenario.get("target_salary", 100000),
                market_rate=custom_scenario.get("market_rate", 90000),
                difficulty=custom_scenario.get("difficulty", "MEDIUM"),
                tips=custom_scenario.get("tips", [])
            )
        elif scenario_id:
            scenario = next(
                (s for s in self.PRACTICE_SCENARIOS if s.id == scenario_id),
                self.PRACTICE_SCENARIOS[0]
            )
        else:
            scenario = self.PRACTICE_SCENARIOS[0]

        # Create session
        session = {
            "id": session_id,
            "user_id": user_id,
            "scenario": scenario,
            "exchanges": [],
            "status": "IN_PROGRESS",
            "started_at": datetime.utcnow().isoformat()
        }

        self.active_sessions[session_id] = session

        # Generate initial employer statement
        employer_statement = await self._generate_employer_statement(scenario, "initial")

        session["exchanges"].append({
            "role": "employer",
            "message": employer_statement,
            "timestamp": datetime.utcnow().isoformat()
        })

        return {
            "session_id": session_id,
            "scenario": {
                "id": scenario.id,
                "title": scenario.title,
                "situation": scenario.situation,
                "initial_offer": scenario.initial_offer,
                "target_salary": scenario.target_salary,
                "market_rate": scenario.market_rate,
                "difficulty": scenario.difficulty,
                "tips": scenario.tips
            },
            "employer_message": employer_statement,
            "guidance": "Respond to this offer. Remember to be professional and justify your counter-offer with your value."
        }

    async def submit_response(
        self,
        session_id: str,
        response: str
    ) -> Tuple[NegotiationFeedback, Optional[str]]:
        """Submit a negotiation response and get feedback"""
        session = self.active_sessions.get(session_id)
        if not session:
            raise ValueError("Session not found")

        scenario = session["scenario"]
        last_employer_msg = next(
            (e["message"] for e in reversed(session["exchanges"]) if e["role"] == "employer"),
            ""
        )

        # Evaluate response
        feedback = await self._evaluate_response(
            scenario=scenario,
            employer_statement=last_employer_msg,
            candidate_response=response
        )

        # Record exchange
        session["exchanges"].append({
            "role": "candidate",
            "message": response,
            "feedback": {
                "score": feedback.score,
                "effectiveness": feedback.effectiveness
            },
            "timestamp": datetime.utcnow().isoformat()
        })

        # Generate employer follow-up if session continues
        employer_followup = None
        if len(session["exchanges"]) < 6:  # Max 3 rounds
            employer_followup = await self._generate_employer_statement(
                scenario,
                "followup",
                candidate_response=response,
                round_number=len(session["exchanges"]) // 2
            )
            session["exchanges"].append({
                "role": "employer",
                "message": employer_followup,
                "timestamp": datetime.utcnow().isoformat()
            })
        else:
            session["status"] = "COMPLETED"

        return feedback, employer_followup

    async def get_negotiation_advice(
        self,
        question: str,
        context: Dict[str, Any]
    ) -> str:
        """Get personalized negotiation advice"""
        try:
            prompt = ChatPromptTemplate.from_template(self.NEGOTIATION_COACHING_PROMPT)
            chain = self.llm_service.create_chain(prompt)

            result = await self.llm_service.invoke_chain(chain, {
                "current_salary": context.get("current_salary", 0),
                "target_role": context.get("target_role", "the position"),
                "target_salary": context.get("target_salary", 0),
                "location": context.get("location", "unspecified"),
                "experience": context.get("experience", "several years"),
                "skills": ", ".join(context.get("skills", [])[:5]) or "various skills",
                "question": question
            })

            return result.strip()

        except Exception as e:
            logger.error(f"Error getting negotiation advice: {e}")
            return "I recommend researching market rates for your role and preparing specific examples of your achievements to justify your target salary."

    async def get_market_rate(
        self,
        role: str,
        location: str,
        experience: str,
        skills: Optional[List[str]] = None,
        industry: Optional[str] = None
    ) -> Dict[str, Any]:
        """Get salary market rate information"""
        try:
            prompt = ChatPromptTemplate.from_template(self.MARKET_RATE_PROMPT)
            chain = self.llm_service.create_chain(prompt)

            result = await self.llm_service.invoke_chain(chain, {
                "role": role,
                "location": location,
                "experience": experience,
                "skills": ", ".join(skills) if skills else "general skills",
                "industry": industry or "general"
            })

            # Parse JSON response
            result_clean = result.strip()
            if "```" in result_clean:
                result_clean = result_clean.split("```")[1]
                if result_clean.startswith("json"):
                    result_clean = result_clean[4:]

            return json.loads(result_clean)

        except Exception as e:
            logger.error(f"Error getting market rate: {e}")
            return {
                "salary_range": {
                    "low": 70000,
                    "median": 90000,
                    "high": 120000,
                    "currency": "USD"
                },
                "note": "Please research specific rates for your location and industry."
            }

    async def compare_offers(
        self,
        offers: List[Dict[str, Any]],
        priorities: Optional[List[str]] = None
    ) -> OfferComparison:
        """Compare multiple job offers"""
        try:
            prompt = ChatPromptTemplate.from_template(self.OFFER_COMPARISON_PROMPT)
            chain = self.llm_service.create_chain(prompt)

            result = await self.llm_service.invoke_chain(chain, {
                "offers_json": json.dumps(offers, indent=2),
                "priorities": ", ".join(priorities) if priorities else "compensation, growth, work-life balance"
            })

            # Parse JSON response
            result_clean = result.strip()
            if "```" in result_clean:
                result_clean = result_clean.split("```")[1]
                if result_clean.startswith("json"):
                    result_clean = result_clean[4:]

            data = json.loads(result_clean)

            return OfferComparison(
                recommended_offer_id=data.get("recommended_offer_id", ""),
                total_value_ranking=data.get("total_value_ranking", []),
                analysis=data.get("analysis", {}),
                key_factors=data.get("key_factors", []),
                recommendation_reasoning=data.get("recommendation_reasoning", "")
            )

        except Exception as e:
            logger.error(f"Error comparing offers: {e}")
            # Return basic comparison
            if offers:
                sorted_offers = sorted(offers, key=lambda x: x.get("salary", 0), reverse=True)
                return OfferComparison(
                    recommended_offer_id=sorted_offers[0].get("id", "offer_1"),
                    total_value_ranking=[o.get("id", f"offer_{i}") for i, o in enumerate(sorted_offers)],
                    analysis={},
                    key_factors=["base salary"],
                    recommendation_reasoning="Based on highest base salary. Consider other factors too."
                )
            raise

    async def _evaluate_response(
        self,
        scenario: NegotiationScenario,
        employer_statement: str,
        candidate_response: str
    ) -> NegotiationFeedback:
        """Evaluate a candidate's negotiation response"""
        try:
            prompt = ChatPromptTemplate.from_template(self.NEGOTIATION_RESPONSE_PROMPT)
            chain = self.llm_service.create_chain(prompt)

            result = await self.llm_service.invoke_chain(chain, {
                "scenario": scenario.situation,
                "initial_offer": scenario.initial_offer,
                "target_salary": scenario.target_salary,
                "market_rate": scenario.market_rate,
                "employer_statement": employer_statement,
                "candidate_response": candidate_response
            })

            # Parse JSON response
            result_clean = result.strip()
            if "```" in result_clean:
                result_clean = result_clean.split("```")[1]
                if result_clean.startswith("json"):
                    result_clean = result_clean[4:]

            data = json.loads(result_clean)

            return NegotiationFeedback(
                score=float(data.get("score", 70)),
                effectiveness=data.get("effectiveness", "MODERATE"),
                strengths=data.get("strengths", []),
                improvements=data.get("improvements", []),
                suggested_response=data.get("suggested_response", ""),
                tactics_used=data.get("tactics_used", [])
            )

        except Exception as e:
            logger.warning(f"Error evaluating response: {e}")
            return NegotiationFeedback(
                score=65,
                effectiveness="MODERATE",
                strengths=["Responded to the offer"],
                improvements=["Be more specific about your value"],
                suggested_response="",
                tactics_used=[]
            )

    async def _generate_employer_statement(
        self,
        scenario: NegotiationScenario,
        stage: str,
        candidate_response: Optional[str] = None,
        round_number: int = 0
    ) -> str:
        """Generate a realistic employer statement"""
        try:
            if stage == "initial":
                prompt_text = f"""You are a hiring manager making an offer.

Scenario: {scenario.situation}
Initial Offer: ${scenario.initial_offer:,}

Generate a realistic opening statement presenting this offer. Be professional and enthusiastic about the candidate.

Keep it under 100 words.

Statement:"""
            else:
                prompt_text = f"""You are a hiring manager responding to a salary negotiation.

Scenario: {scenario.situation}
Initial Offer: ${scenario.initial_offer:,}
Candidate's Response: {candidate_response}
Round: {round_number}

Generate a realistic employer response. You can:
- Slightly increase the offer (not to target immediately)
- Mention budget constraints
- Offer non-salary benefits
- Ask for justification

Be realistic and professional. Keep it under 80 words.

Statement:"""

            prompt = ChatPromptTemplate.from_template(prompt_text)
            chain = self.llm_service.create_chain(prompt)
            result = await self.llm_service.invoke_chain(chain, {})

            return result.strip()

        except Exception as e:
            logger.warning(f"Error generating employer statement: {e}")
            if stage == "initial":
                return f"We're excited to offer you the position at ${scenario.initial_offer:,}. This reflects our standard range for this role. When can you start?"
            else:
                return "I appreciate your perspective. Let me discuss with my team and see what we can do."

    def get_practice_scenarios(self) -> List[Dict[str, Any]]:
        """Get available practice scenarios"""
        return [
            {
                "id": s.id,
                "title": s.title,
                "situation": s.situation,
                "difficulty": s.difficulty,
                "initial_offer": s.initial_offer,
                "target_salary": s.target_salary
            }
            for s in self.PRACTICE_SCENARIOS
        ]


# Global instance
salary_negotiation_service = SalaryNegotiationService()
