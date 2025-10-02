from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import hashlib
import jwt
from emergentintegrations.llm.chat import LlmChat, UserMessage
import json
import re

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'homeschool-hub-secret-key-change-in-production')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION_HOURS = 24 * 7  # 7 days

# Gemini API configuration
GEMINI_API_KEY = os.environ['GEMINI_API_KEY']

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer()

# Models
class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    role: str  # 'teacher' or 'student'
    grade_level: Optional[int] = None  # Only for students
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    username: str
    password: str
    role: str
    grade_level: Optional[int] = None

class UserLogin(BaseModel):
    username: str
    password: str

class Assignment(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    source_text: str
    questions: List[dict]
    content_type: str = "quiz"  # "quiz" or "reading_comprehension"
    story: Optional[dict] = None  # For reading comprehension assignments
    difficulty_level: Optional[int] = None  # 1-10 for reading comprehension
    created_by: str  # teacher user id
    assigned_to: List[str]  # list of student user ids
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AssignmentCreate(BaseModel):
    title: str
    source_text: str
    assigned_to: List[str]
    content_type: str = "quiz"
    difficulty_level: Optional[int] = None
    question_count: int = 5

class Submission(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    assignment_id: str
    student_id: str
    answers: List[dict]  # List of {question_id, answer, is_correct}
    score: float
    submitted_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class SubmissionCreate(BaseModel):
    assignment_id: str
    answers: List[dict]  # List of {question_id, answer}

class QuestionGenerate(BaseModel):
    source_text: str
    question_count: int = 5
    content_type: str = "quiz"  # "quiz" or "reading_comprehension"
    difficulty_level: Optional[int] = None  # 1-10 for reading comprehension

# Helper functions
def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

def verify_password(password: str, hashed: str) -> bool:
    return hash_password(password) == hashed

def create_access_token(user_data: dict) -> str:
    expire = datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    to_encode = {**user_data, "exp": expire}
    return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("id")
        if user_id is None:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
        
        user = await db.users.find_one({"id": user_id})
        if user is None:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
        
        return User(**user)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

async def require_teacher(current_user: User = Depends(get_current_user)):
    if current_user.role != "teacher":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Teacher access required")
    return current_user

async def generate_questions_with_gemini(source_text: str, question_count: int = 5, content_type: str = "quiz", difficulty_level: Optional[int] = None) -> List[dict]:
    """Generate questions using Gemini AI"""
    
    if content_type == "reading_comprehension":
        # Generate reading comprehension with story + questions
        grade_levels = {
            1: "first grade (simple words, basic sentences)",
            2: "second grade (short paragraphs, familiar topics)", 
            3: "third grade (longer stories, descriptive language)",
            4: "fourth grade (chapter-style stories, more complex vocabulary)",
            5: "fifth grade (detailed narratives, intermediate vocabulary)",
            6: "sixth grade (sophisticated stories, advanced vocabulary)",
            7: "seventh grade (complex themes, literary devices)",
            8: "eighth grade (mature themes, advanced sentence structure)",
            9: "ninth grade (high school level complexity, abstract concepts)",
            10: "advanced ninth grade (college prep level, sophisticated analysis)"
        }
        
        grade_description = grade_levels.get(difficulty_level or 3, "third grade level")
        
        system_message = f"""
You are an educational content creator. Generate a reading comprehension exercise with a short story followed by questions.

Create a response with this EXACT JSON structure:
{{
  "story": {{
    "title": "Story Title",
    "content": "The complete story text here..."
  }},
  "questions": [
    {{
      "id": "unique_id",
      "type": "multiple_choice",
      "question": "Question about the story?",
      "options": ["A) Option 1", "B) Option 2", "C) Option 3", "D) Option 4"],
      "correct_answer": "A"
    }}
  ]
}}

Requirements:
- Write a short story (200-400 words) appropriate for {grade_description}
- Generate exactly {question_count} questions about the story
- Mix question types: 60% multiple choice, 25% true/false, 15% fill-in-the-blank
- Questions should test reading comprehension: main idea, details, inference, vocabulary
- Story should be engaging and age-appropriate for the difficulty level
- Use vocabulary and sentence complexity suitable for {grade_description}

Story topics can include: adventure, friendship, animals, nature, family, school, or mystery.
"""
    else:
        # Regular quiz generation from provided text
        system_message = f"""
You are an educational content creator. Generate a mixed-format quiz from the provided text. 
Return ONLY a valid JSON array with exactly this structure:
[
  {{
    "id": "unique_id",
    "type": "multiple_choice",
    "question": "Question text?",
    "options": ["A) Option 1", "B) Option 2", "C) Option 3", "D) Option 4"],
    "correct_answer": "A"
  }},
  {{
    "id": "unique_id",
    "type": "true_false", 
    "question": "Statement to evaluate?",
    "correct_answer": "true"
  }},
  {{
    "id": "unique_id",
    "type": "fill_blank",
    "question": "The capital of France is ____.",
    "correct_answer": "Paris"
  }}
]

Generate exactly {question_count} questions with this mix:
- 60% multiple choice questions
- 25% true/false questions  
- 15% fill-in-the-blank questions

Ensure questions are appropriate for elementary/middle school levels and cover the main concepts from the text.
"""
    
    try:
        chat = LlmChat(
            api_key=GEMINI_API_KEY,
            session_id=f"quiz-generation-{uuid.uuid4()}",
            system_message=system_message
        ).with_model("gemini", "gemini-2.5-pro")
        
        user_message = UserMessage(
            text=f"Generate quiz questions from this text:\n\n{source_text}"
        )
        
        if content_type == "reading_comprehension":
            user_message = UserMessage(
                text=f"Generate a reading comprehension exercise with {question_count} questions at difficulty level {difficulty_level or 3}. {source_text if source_text.strip() else 'Create an original story.'}"
            )
        else:
            user_message = UserMessage(
                text=f"Generate {question_count} quiz questions from this text:\n\n{source_text}"
            )
        
        response = await chat.send_message(user_message)
        
        if content_type == "reading_comprehension":
            # Extract JSON object for reading comprehension
            json_match = re.search(r'\{.*\}', response, re.DOTALL)
            if json_match:
                result_json = json_match.group(0)
                result = json.loads(result_json)
                
                # Ensure questions have unique IDs
                if 'questions' in result:
                    for i, question in enumerate(result['questions']):
                        if 'id' not in question:
                            question['id'] = str(uuid.uuid4())
                
                return result
            else:
                raise ValueError("Could not extract JSON from AI response")
        else:
            # Extract JSON array for regular quiz
            json_match = re.search(r'\[.*\]', response, re.DOTALL)
            if json_match:
                questions_json = json_match.group(0)
                questions = json.loads(questions_json)
                
                # Add unique IDs if not present
                for i, question in enumerate(questions):
                    if 'id' not in question:
                        question['id'] = str(uuid.uuid4())
                
                return questions
            else:
                raise ValueError("Could not extract JSON from AI response")
            
    except Exception as e:
        logging.error(f"Error generating questions with Gemini: {e}")
        # Fallback to sample questions
        return [
            {
                "id": str(uuid.uuid4()),
                "type": "multiple_choice",
                "question": "Based on the text, which of the following is correct?",
                "options": ["A) Option 1", "B) Option 2", "C) Option 3", "D) Option 4"],
                "correct_answer": "A"
            },
            {
                "id": str(uuid.uuid4()),
                "type": "true_false",
                "question": "The information in the text is factual.",
                "correct_answer": "true"
            }
        ]

def calculate_score(questions: List[dict], answers: List[dict]) -> tuple:
    """Calculate score and return detailed results"""
    total_questions = len(questions)
    correct_answers = 0
    detailed_results = []
    
    # Create a mapping of question_id to question
    question_map = {q['id']: q for q in questions}
    
    for answer in answers:
        question_id = answer['question_id']
        student_answer = answer['answer'].strip().lower()
        
        if question_id in question_map:
            question = question_map[question_id]
            correct_answer = question['correct_answer'].strip().lower()
            
            is_correct = False
            if question['type'] == 'multiple_choice':
                is_correct = student_answer == correct_answer
            elif question['type'] == 'true_false':
                is_correct = student_answer == correct_answer
            elif question['type'] == 'fill_blank':
                # More flexible matching for fill-in-the-blank
                is_correct = correct_answer in student_answer or student_answer in correct_answer
            
            if is_correct:
                correct_answers += 1
            
            detailed_results.append({
                'question_id': question_id,
                'answer': answer['answer'],
                'is_correct': is_correct
            })
    
    score = (correct_answers / total_questions * 100) if total_questions > 0 else 0
    return score, detailed_results

# Authentication endpoints
@api_router.post("/auth/register")
async def register(user_data: UserCreate):
    # Check if username already exists
    existing_user = await db.users.find_one({"username": user_data.username})
    if existing_user:
        raise HTTPException(status_code=400, detail="Username already exists")
    
    # Create new user
    user = User(
        username=user_data.username,
        role=user_data.role,
        grade_level=user_data.grade_level
    )
    
    # Store hashed password separately
    user_doc = user.dict()
    user_doc['password'] = hash_password(user_data.password)
    
    await db.users.insert_one(user_doc)
    
    # Create JWT token
    token = create_access_token({"id": user.id, "username": user.username, "role": user.role})
    
    return {"message": "User created successfully", "token": token, "user": user}

@api_router.post("/auth/login")
async def login(login_data: UserLogin):
    # Find user
    user_doc = await db.users.find_one({"username": login_data.username})
    if not user_doc or not verify_password(login_data.password, user_doc['password']):
        raise HTTPException(status_code=400, detail="Invalid username or password")
    
    user = User(**{k: v for k, v in user_doc.items() if k != 'password'})
    
    # Create JWT token
    token = create_access_token({"id": user.id, "username": user.username, "role": user.role})
    
    return {"message": "Login successful", "token": token, "user": user}

@api_router.get("/auth/me")
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

# Question generation endpoint
@api_router.post("/questions/generate")
async def generate_questions(question_data: QuestionGenerate, teacher: User = Depends(require_teacher)):
    result = await generate_questions_with_gemini(
        source_text=question_data.source_text,
        question_count=question_data.question_count,
        content_type=question_data.content_type,
        difficulty_level=question_data.difficulty_level
    )
    
    if question_data.content_type == "reading_comprehension":
        return {"story": result.get("story"), "questions": result.get("questions", [])}
    else:
        return {"questions": result}

# Assignment endpoints
@api_router.post("/assignments", response_model=Assignment)
async def create_assignment(assignment_data: AssignmentCreate, teacher: User = Depends(require_teacher)):
    # Generate questions from source text
    result = await generate_questions_with_gemini(
        source_text=assignment_data.source_text,
        question_count=assignment_data.question_count,
        content_type=assignment_data.content_type,
        difficulty_level=assignment_data.difficulty_level
    )
    
    if assignment_data.content_type == "reading_comprehension":
        assignment = Assignment(
            title=assignment_data.title,
            source_text=assignment_data.source_text,
            questions=result.get("questions", []),
            content_type=assignment_data.content_type,
            story=result.get("story"),
            difficulty_level=assignment_data.difficulty_level,
            created_by=teacher.id,
            assigned_to=assignment_data.assigned_to
        )
    else:
        assignment = Assignment(
            title=assignment_data.title,
            source_text=assignment_data.source_text,
            questions=result,
            content_type=assignment_data.content_type,
            created_by=teacher.id,
            assigned_to=assignment_data.assigned_to
        )
    
    await db.assignments.insert_one(assignment.dict())
    return assignment

@api_router.get("/assignments", response_model=List[Assignment])
async def get_assignments(current_user: User = Depends(get_current_user)):
    if current_user.role == "teacher":
        # Teachers see all assignments they created
        assignments = await db.assignments.find({"created_by": current_user.id}).to_list(1000)
    else:
        # Students see assignments assigned to them
        assignments = await db.assignments.find({"assigned_to": current_user.id}).to_list(1000)
    
    return [Assignment(**assignment) for assignment in assignments]

@api_router.get("/assignments/{assignment_id}", response_model=Assignment)
async def get_assignment(assignment_id: str, current_user: User = Depends(get_current_user)):
    assignment = await db.assignments.find_one({"id": assignment_id})
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")
    
    # Check permissions
    if current_user.role == "student" and current_user.id not in assignment["assigned_to"]:
        raise HTTPException(status_code=403, detail="Not assigned to this assignment")
    
    return Assignment(**assignment)

@api_router.delete("/assignments/{assignment_id}")
async def delete_assignment(assignment_id: str, teacher: User = Depends(require_teacher)):
    # Check if assignment exists and belongs to teacher
    assignment = await db.assignments.find_one({"id": assignment_id, "created_by": teacher.id})
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found or not owned by teacher")
    
    # Delete the assignment
    await db.assignments.delete_one({"id": assignment_id})
    
    # Also delete any submissions for this assignment
    await db.submissions.delete_many({"assignment_id": assignment_id})
    
    return {"message": "Assignment deleted successfully"}

# Submission endpoints
@api_router.post("/submissions", response_model=Submission)
async def submit_assignment(submission_data: SubmissionCreate, current_user: User = Depends(get_current_user)):
    if current_user.role != "student":
        raise HTTPException(status_code=403, detail="Only students can submit assignments")
    
    # Check if assignment exists and is assigned to student
    assignment = await db.assignments.find_one({"id": submission_data.assignment_id})
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")
    
    if current_user.id not in assignment["assigned_to"]:
        raise HTTPException(status_code=403, detail="Not assigned to this assignment")
    
    # Check if already submitted
    existing_submission = await db.submissions.find_one({
        "assignment_id": submission_data.assignment_id,
        "student_id": current_user.id
    })
    if existing_submission:
        raise HTTPException(status_code=400, detail="Assignment already submitted")
    
    # Calculate score
    score, detailed_answers = calculate_score(assignment["questions"], submission_data.answers)
    
    submission = Submission(
        assignment_id=submission_data.assignment_id,
        student_id=current_user.id,
        answers=detailed_answers,
        score=score
    )
    
    await db.submissions.insert_one(submission.dict())
    return submission

@api_router.get("/submissions/assignment/{assignment_id}", response_model=List[Submission])
async def get_assignment_submissions(assignment_id: str, teacher: User = Depends(require_teacher)):
    submissions = await db.submissions.find({"assignment_id": assignment_id}).to_list(1000)
    return [Submission(**submission) for submission in submissions]

@api_router.get("/submissions/student/{student_id}", response_model=List[Submission])
async def get_student_submissions(student_id: str, current_user: User = Depends(get_current_user)):
    # Students can only see their own submissions, teachers can see any
    if current_user.role == "student" and current_user.id != student_id:
        raise HTTPException(status_code=403, detail="Can only view your own submissions")
    
    submissions = await db.submissions.find({"student_id": student_id}).to_list(1000)
    return [Submission(**submission) for submission in submissions]

# Student management (for teachers)
@api_router.get("/students", response_model=List[User])
async def get_students(teacher: User = Depends(require_teacher)):
    students = await db.users.find({"role": "student"}).to_list(1000)
    return [User(**{k: v for k, v in student.items() if k != 'password'}) for student in students]

# Gradebook endpoint
@api_router.get("/gradebook")
async def get_gradebook(teacher: User = Depends(require_teacher)):
    # Get all assignments created by teacher
    assignments = await db.assignments.find({"created_by": teacher.id}).to_list(1000)
    
    # Get all students
    students = await db.users.find({"role": "student"}).to_list(1000)
    
    # Get all submissions for teacher's assignments
    assignment_ids = [assignment["id"] for assignment in assignments]
    submissions = await db.submissions.find({"assignment_id": {"$in": assignment_ids}}).to_list(1000)
    
    # Organize data for gradebook
    gradebook_data = []
    for student in students:
        student_data = {
            "student_id": student["id"],
            "student_name": student["username"],
            "grade_level": student.get("grade_level"),
            "assignments": []
        }
        
        for assignment in assignments:
            # Find submission for this student and assignment
            submission = next(
                (s for s in submissions if s["student_id"] == student["id"] and s["assignment_id"] == assignment["id"]),
                None
            )
            
            assignment_data = {
                "assignment_id": assignment["id"],
                "assignment_title": assignment["title"],
                "score": submission["score"] if submission else None,
                "submitted": submission is not None,
                "submitted_at": submission["submitted_at"] if submission else None
            }
            
            student_data["assignments"].append(assignment_data)
        
        gradebook_data.append(student_data)
    
    return {
        "assignments": [{"id": a["id"], "title": a["title"]} for a in assignments],
        "students": gradebook_data
    }

# Health check
@api_router.get("/")
async def root():
    return {"message": "Homeschool Hub API is running"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000", "*"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()