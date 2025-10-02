import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios';
import './App.css';

// Import shadcn components
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from './components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs';
import { Badge } from './components/ui/badge';
import { Textarea } from './components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './components/ui/select';
import { Checkbox } from './components/ui/checkbox';
import { Label } from './components/ui/label';
import { Alert, AlertDescription } from './components/ui/alert';
import { Separator } from './components/ui/separator';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Set up axios defaults for authentication
axios.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const response = await axios.get(`${API}/auth/me`);
        setUser(response.data);
      } catch (error) {
        console.error('Auth check failed:', error);
        localStorage.removeItem('token');
      }
    }
    setLoading(false);
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-slate-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-slate-100">
        {user ? (
          <AuthenticatedApp user={user} logout={logout} />
        ) : (
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/auth" element={<AuthPage setUser={setUser} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
      </div>
    </Router>
  );
}

// Landing Page Component
function LandingPage() {
  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">HH</span>
            </div>
            <h1 className="text-xl font-bold text-slate-800">Homeschool Hub</h1>
          </div>
          <Button 
            data-testid="get-started-btn"
            onClick={() => window.location.href = '/auth'}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2"
          >
            Get Started
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-5xl font-bold text-slate-800 mb-6">
            AI-Powered <span className="text-blue-600">Homeschool</span> Management
          </h2>
          <p className="text-xl text-slate-600 mb-8 max-w-2xl mx-auto">
            Transform any text into engaging quizzes and assignments. Manage multiple students with intelligent auto-grading and comprehensive progress tracking.
          </p>
          <Button 
            data-testid="hero-cta-btn"
            onClick={() => window.location.href = '/auth'}
            size="lg"
            className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 text-lg"
          >
            Start Teaching Smarter
          </Button>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 px-6">
        <div className="max-w-6xl mx-auto">
          <h3 className="text-3xl font-bold text-center text-slate-800 mb-12">Everything You Need to Homeschool</h3>
          <div className="grid md:grid-cols-3 gap-8">
            <Card className="bg-white/70 backdrop-blur-sm border-slate-200 hover:shadow-lg transition-all">
              <CardHeader>
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
                  <span className="text-blue-600 text-xl">🤖</span>
                </div>
                <CardTitle className="text-slate-800">AI Quiz Generation</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-slate-600">
                  Paste any text and instantly generate mixed-format quizzes with multiple choice, true/false, and fill-in-the-blank questions.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="bg-white/70 backdrop-blur-sm border-slate-200 hover:shadow-lg transition-all">
              <CardHeader>
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
                  <span className="text-green-600 text-xl">📊</span>
                </div>
                <CardTitle className="text-slate-800">Smart Grading</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-slate-600">
                  Automatic grading for objective questions with detailed progress tracking and comprehensive gradebook management.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="bg-white/70 backdrop-blur-sm border-slate-200 hover:shadow-lg transition-all">
              <CardHeader>
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-4">
                  <span className="text-purple-600 text-xl">👨‍👩‍👧‍👦</span>
                </div>
                <CardTitle className="text-slate-800">Multi-Student Management</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-slate-600">
                  Manage multiple students across different grade levels with individual dashboards and personalized learning paths.
                </CardDescription>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 px-6 bg-blue-600">
        <div className="max-w-4xl mx-auto text-center">
          <h3 className="text-3xl font-bold text-white mb-4">
            Ready to Transform Your Homeschool Experience?
          </h3>
          <p className="text-xl text-blue-100 mb-8">
            Join thousands of homeschool families using AI-powered education tools.
          </p>
          <Button 
            data-testid="bottom-cta-btn"
            onClick={() => window.location.href = '/auth'}
            variant="secondary"
            size="lg"
            className="bg-white text-blue-600 hover:bg-slate-50 px-8 py-3 text-lg"
          >
            Get Started Free
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-800 py-8 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-slate-400">© 2024 Homeschool Hub. Empowering education through AI.</p>
        </div>
      </footer>
    </div>
  );
}

// Authentication Page
function AuthPage({ setUser }) {
  const [mode, setMode] = useState('login');
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    role: '',
    grade_level: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const payload = { ...formData };
      if (payload.role === 'teacher') {
        delete payload.grade_level;
      } else {
        payload.grade_level = parseInt(payload.grade_level);
      }

      console.log('Submitting payload:', payload);
      const response = await axios.post(`${API}${endpoint}`, payload);
      console.log('Registration response:', response.data);
      
      localStorage.setItem('token', response.data.token);
      setUser(response.data.user);
    } catch (error) {
      setError(error.response?.data?.detail || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <Card className="w-full max-w-md bg-white/90 backdrop-blur-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-slate-800">
            {mode === 'login' ? 'Welcome Back' : 'Join Homeschool Hub'}
          </CardTitle>
          <CardDescription className="text-slate-600">
            {mode === 'login' ? 'Sign in to your account' : 'Create your account'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                data-testid="username-input"
                type="text"
                value={formData.username}
                onChange={(e) => setFormData({...formData, username: e.target.value})}
                required
                className="mt-1"
              />
            </div>
            
            <div>
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                data-testid="password-input"
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
                required
                className="mt-1"
              />
            </div>

            {mode === 'register' && (
              <>
                <div>
                  <Label htmlFor="role">Role</Label>
                  <Select value={formData.role} onValueChange={(value) => setFormData({...formData, role: value})}>
                    <SelectTrigger data-testid="role-select" className="mt-1">
                      <SelectValue placeholder="Select your role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="teacher">Teacher</SelectItem>
                      <SelectItem value="student">Student</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {formData.role === 'student' && (
                  <div>
                    <Label htmlFor="grade_level">Grade Level</Label>
                    <Select value={formData.grade_level} onValueChange={(value) => setFormData({...formData, grade_level: value})}>
                      <SelectTrigger data-testid="grade-select" className="mt-1">
                        <SelectValue placeholder="Select grade level" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1st Grade</SelectItem>
                        <SelectItem value="2">2nd Grade</SelectItem>
                        <SelectItem value="3">3rd Grade</SelectItem>
                        <SelectItem value="4">4th Grade</SelectItem>
                        <SelectItem value="5">5th Grade</SelectItem>
                        <SelectItem value="6">6th Grade</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </>
            )}

            {error && (
              <Alert className="border-red-200 bg-red-50">
                <AlertDescription className="text-red-800">{error}</AlertDescription>
              </Alert>
            )}

            <Button 
              data-testid="auth-submit-btn"
              type="submit" 
              className="w-full bg-blue-600 hover:bg-blue-700" 
              disabled={loading || (mode === 'register' && !formData.role) || (mode === 'register' && formData.role === 'student' && !formData.grade_level)}
            >
              {loading ? 'Please wait...' : (mode === 'login' ? 'Sign In' : 'Create Account')}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="text-center">
          <p className="text-sm text-slate-600">
            {mode === 'login' ? "Don't have an account?" : "Already have an account?"}
            <Button 
              data-testid="toggle-mode-btn"
              variant="link" 
              className="ml-1 p-0 h-auto text-blue-600 hover:text-blue-700"
              onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
            >
              {mode === 'login' ? 'Sign up' : 'Sign in'}
            </Button>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}

// Authenticated App Component
function AuthenticatedApp({ user, logout }) {
  return (
    <div>
      {/* Header */}
      <header className="bg-white/90 backdrop-blur-sm border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">HH</span>
            </div>
            <h1 className="text-xl font-bold text-slate-800">Homeschool Hub</h1>
          </div>
          <div className="flex items-center space-x-4">
            <span className="text-sm text-slate-600">
              Welcome, {user.username} 
              <Badge variant="secondary" className="ml-2">{user.role}</Badge>
            </span>
            <Button 
              data-testid="logout-btn"
              variant="outline" 
              size="sm" 
              onClick={logout}
              className="text-slate-600 hover:text-slate-800"
            >
              Logout
            </Button>
          </div>
        </div>
      </header>

      <Routes>
        <Route path="/" element={user.role === 'teacher' ? <TeacherDashboard /> : <StudentDashboard user={user} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

// Teacher Dashboard
function TeacherDashboard() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [assignments, setAssignments] = useState([]);
  const [students, setStudents] = useState([]);
  const [gradebook, setGradebook] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [assignmentsRes, studentsRes, gradebookRes] = await Promise.all([
        axios.get(`${API}/assignments`),
        axios.get(`${API}/students`),
        axios.get(`${API}/gradebook`)
      ]);
      
      setAssignments(assignmentsRes.data);
      setStudents(studentsRes.data);
      setGradebook(gradebookRes.data);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAssignment = async (assignmentId, title) => {
    if (window.confirm(`Are you sure you want to delete "${title}"? This will also remove all student submissions for this assignment.`)) {
      try {
        await axios.delete(`${API}/assignments/${assignmentId}`);
        alert('Assignment deleted successfully!');
        loadData(); // Refresh the data
      } catch (error) {
        console.error('Error deleting assignment:', error);
        alert('Failed to delete assignment. Please try again.');
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      <div data-testid="teacher-dashboard">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3 mb-8">
            <TabsTrigger data-testid="overview-tab" value="dashboard">Overview</TabsTrigger>
            <TabsTrigger data-testid="create-assignment-tab" value="create">Create Assignment</TabsTrigger>
            <TabsTrigger data-testid="gradebook-tab" value="gradebook">Gradebook</TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="space-y-6">
            <div className="grid md:grid-cols-3 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Total Assignments</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-blue-600">{assignments.length}</div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Active Students</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-green-600">{students.length}</div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Completion Rate</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-purple-600">85%</div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Recent Assignments</CardTitle>
              </CardHeader>
              <CardContent>
                {assignments.length === 0 ? (
                  <p className="text-slate-500 text-center py-8">No assignments created yet. Create your first assignment!</p>
                ) : (
                  <div className="space-y-4">
                    {assignments.slice(0, 5).map((assignment) => (
                      <div key={assignment.id} className="flex justify-between items-center p-4 border border-slate-200 rounded-lg">
                        <div>
                          <h3 className="font-medium text-slate-800">{assignment.title}</h3>
                          <p className="text-sm text-slate-600">
                            {assignment.content_type === 'reading_comprehension' ? 'Reading Comprehension' : 'Quiz'} • 
                            {assignment.questions?.length || 0} questions • 
                            Created {new Date(assignment.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Badge variant="outline">{assignment.assigned_to.length} students</Badge>
                          <Button
                            data-testid={`delete-assignment-${assignment.id}`}
                            variant="outline"
                            size="sm"
                            onClick={() => handleDeleteAssignment(assignment.id, assignment.title)}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            Delete
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="create">
            <CreateAssignmentForm students={students} onAssignmentCreated={loadData} />
          </TabsContent>

          <TabsContent value="gradebook">
            <GradebookView gradebook={gradebook} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

// Create Assignment Form Component
function CreateAssignmentForm({ students, onAssignmentCreated }) {
  const [formData, setFormData] = useState({
    title: '',
    source_text: '',
    assigned_to: [],
    content_type: 'quiz',
    difficulty_level: 3,
    question_count: 5
  });
  const [generatedQuestions, setGeneratedQuestions] = useState([]);
  const [generatedStory, setGeneratedStory] = useState(null);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);

  const generateQuestions = async () => {
    if (formData.content_type === 'quiz' && !formData.source_text.trim()) {
      alert('Please provide source text for the quiz.');
      return;
    }
    
    setLoading(true);
    try {
      // Increase timeout for AI operations
      const response = await axios.post(`${API}/questions/generate`, {
        source_text: formData.source_text,
        question_count: formData.question_count,
        content_type: formData.content_type,
        difficulty_level: formData.difficulty_level
      }, { timeout: 60000 }); // 60 second timeout
      
      if (response.data) {
        if (formData.content_type === 'reading_comprehension') {
          setGeneratedQuestions(response.data.questions || []);
          setGeneratedStory(response.data.story || null);
        } else {
          setGeneratedQuestions(response.data.questions || []);
          setGeneratedStory(null);
        }
        
        if ((response.data.questions && response.data.questions.length > 0)) {
          setStep(2);
        } else {
          throw new Error('No questions generated');
        }
      } else {
        throw new Error('Invalid response from server');
      }
    } catch (error) {
      console.error('Error generating questions:', error);
      alert('Failed to generate content. Please try again or check your internet connection.');
    } finally {
      setLoading(false);
    }
  };

  const createAssignment = async () => {
    setLoading(true);
    try {
      await axios.post(`${API}/assignments`, formData);
      // Reset form
      setFormData({ title: '', source_text: '', assigned_to: [] });
      setGeneratedQuestions([]);
      setStep(1);
      onAssignmentCreated();
      alert('Assignment created successfully!');
    } catch (error) {
      console.error('Error creating assignment:', error);
      alert('Failed to create assignment. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card data-testid="create-assignment-form">
      <CardHeader>
        <CardTitle>Create New Assignment</CardTitle>
        <CardDescription>Generate questions from any text using AI</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {step === 1 && (
          <>
            <div>
              <Label htmlFor="title">Assignment Title</Label>
              <Input
                id="title"
                data-testid="assignment-title-input"
                value={formData.title}
                onChange={(e) => setFormData({...formData, title: e.target.value})}
                placeholder="e.g., Photosynthesis Quiz"
                className="mt-1"
              />
            </div>

            <Tabs value={formData.content_type} onValueChange={(value) => setFormData({...formData, content_type: value})} className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="quiz">Quiz from Text</TabsTrigger>
                <TabsTrigger value="reading_comprehension">Reading Comprehension</TabsTrigger>
              </TabsList>
              
              <TabsContent value="quiz" className="space-y-4">
                <div>
                  <Label htmlFor="source_text">Source Text</Label>
                  <Textarea
                    id="source_text"
                    data-testid="source-text-input"
                    value={formData.source_text}
                    onChange={(e) => setFormData({...formData, source_text: e.target.value})}
                    placeholder="Paste the text you want to create questions from..."
                    className="mt-1 min-h-[200px]"
                  />
                </div>
              </TabsContent>
              
              <TabsContent value="reading_comprehension" className="space-y-4">
                <div>
                  <Label htmlFor="difficulty_level">Difficulty Level</Label>
                  <Select value={formData.difficulty_level.toString()} onValueChange={(value) => setFormData({...formData, difficulty_level: parseInt(value)})}>
                    <SelectTrigger data-testid="difficulty-select" className="mt-1">
                      <SelectValue placeholder="Select difficulty level" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">Level 1 - 1st Grade</SelectItem>
                      <SelectItem value="2">Level 2 - 2nd Grade</SelectItem>
                      <SelectItem value="3">Level 3 - 3rd Grade</SelectItem>
                      <SelectItem value="4">Level 4 - 4th Grade</SelectItem>
                      <SelectItem value="5">Level 5 - 5th Grade</SelectItem>
                      <SelectItem value="6">Level 6 - 6th Grade</SelectItem>
                      <SelectItem value="7">Level 7 - 7th Grade</SelectItem>
                      <SelectItem value="8">Level 8 - 8th Grade</SelectItem>
                      <SelectItem value="9">Level 9 - 9th Grade</SelectItem>
                      <SelectItem value="10">Level 10 - Advanced 9th Grade</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="story_prompt">Story Theme/Prompt (Optional)</Label>
                  <Textarea
                    id="story_prompt"
                    value={formData.source_text}
                    onChange={(e) => setFormData({...formData, source_text: e.target.value})}
                    placeholder="Optional: Provide a theme or prompt for the story (e.g., 'adventure in space', 'friendship story')..."
                    className="mt-1 min-h-[100px]"
                  />
                </div>
              </TabsContent>
            </Tabs>

            <div>
              <Label htmlFor="question_count">Number of Questions</Label>
              <Select value={formData.question_count.toString()} onValueChange={(value) => setFormData({...formData, question_count: parseInt(value)})}>
                <SelectTrigger data-testid="question-count-select" className="mt-1">
                  <SelectValue placeholder="Select number of questions" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">5 Questions</SelectItem>
                  <SelectItem value="10">10 Questions</SelectItem>
                  <SelectItem value="15">15 Questions</SelectItem>
                  <SelectItem value="30">30 Questions</SelectItem>
                  <SelectItem value="40">40 Questions</SelectItem>
                  <SelectItem value="50">50 Questions</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <Button 
              data-testid="generate-questions-btn"
              onClick={generateQuestions} 
              disabled={loading || !formData.title}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {loading ? (
                <div className="flex items-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Generating {formData.content_type === 'reading_comprehension' ? 'Story & Questions' : 'Questions'} with AI...
                </div>
              ) : (
                `Generate ${formData.content_type === 'reading_comprehension' ? 'Story & Questions' : 'Questions'} with AI`
              )}
            </Button>
          </>
        )}
        
        {step === 2 && (
          <>
            {generatedStory && (
              <div className="border border-slate-200 rounded-lg p-4 bg-blue-50 mb-6">
                <h3 className="font-medium mb-3 text-blue-800">Generated Story</h3>
                <div className="bg-white p-4 rounded border">
                  <h4 className="text-lg font-semibold mb-3 text-slate-800">{generatedStory.title}</h4>
                  <div className="prose prose-sm max-w-none text-slate-700 leading-relaxed">
                    {generatedStory.content}
                  </div>
                </div>
              </div>
            )}
            
            <div className="border border-slate-200 rounded-lg p-4 bg-slate-50">
              <h3 className="font-medium mb-4">Generated Questions ({generatedQuestions.length})</h3>
              <div className="space-y-4 max-h-80 overflow-y-auto">
                {generatedQuestions.map((question, index) => (
                  <div key={question.id} className="bg-white p-4 rounded border">
                    <div className="flex items-center justify-between mb-2">
                      <Badge variant={question.type === 'multiple_choice' ? 'default' : question.type === 'true_false' ? 'secondary' : 'outline'}>
                        {question.type.replace('_', ' ')}
                      </Badge>
                      <span className="text-xs text-slate-500">Question {index + 1}</span>
                    </div>
                    <p className="font-medium mb-2">{question.question}</p>
                    {question.options && (
                      <div className="space-y-1">
                        {question.options.map((option, i) => (
                          <div key={i} className={`text-sm p-1 rounded ${option.startsWith(question.correct_answer) ? 'bg-green-100 text-green-800' : 'text-slate-600'}`}>
                            {option}
                          </div>
                        ))}
                      </div>
                    )}
                    {!question.options && (
                      <p className="text-sm text-green-700 bg-green-100 p-2 rounded">
                        Answer: {question.correct_answer}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
            
            <div>
              <Label>Assign to Students</Label>
              <div className="mt-2 space-y-2 max-h-40 overflow-y-auto">
                {students.map((student) => (
                  <div key={student.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={`student-${student.id}`}
                      data-testid={`assign-student-${student.id}`}
                      checked={formData.assigned_to.includes(student.id)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setFormData({...formData, assigned_to: [...formData.assigned_to, student.id]});
                        } else {
                          setFormData({...formData, assigned_to: formData.assigned_to.filter(id => id !== student.id)});
                        }
                      }}
                    />
                    <Label htmlFor={`student-${student.id}`} className="text-sm">
                      {student.username} (Grade {student.grade_level})
                    </Label>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="flex space-x-3">
              <Button 
                data-testid="back-to-edit-btn"
                variant="outline" 
                onClick={() => setStep(1)}
              >
                Back to Edit
              </Button>
              <Button 
                data-testid="create-assignment-btn"
                onClick={createAssignment} 
                disabled={loading || formData.assigned_to.length === 0}
                className="bg-green-600 hover:bg-green-700"
              >
                {loading ? 'Creating Assignment...' : 'Create Assignment'}
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

// Gradebook Component
function GradebookView({ gradebook }) {
  if (!gradebook) {
    return (
      <Card>
        <CardContent className="text-center py-8">
          <p className="text-slate-500">Loading gradebook...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="gradebook-view">
      <CardHeader>
        <CardTitle>Student Gradebook</CardTitle>
        <CardDescription>Overview of all student performance</CardDescription>
      </CardHeader>
      <CardContent>
        {gradebook.students.length === 0 ? (
          <p className="text-slate-500 text-center py-8">No students enrolled yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left p-3 font-medium text-slate-700">Student</th>
                  <th className="text-left p-3 font-medium text-slate-700">Grade</th>
                  {gradebook.assignments.map((assignment) => (
                    <th key={assignment.id} className="text-center p-3 font-medium text-slate-700 min-w-[120px]">
                      {assignment.title}
                    </th>
                  ))}
                  <th className="text-center p-3 font-medium text-slate-700">Average</th>
                </tr>
              </thead>
              <tbody>
                {gradebook.students.map((student) => {
                  const completedAssignments = student.assignments.filter(a => a.submitted);
                  const average = completedAssignments.length > 0 
                    ? Math.round(completedAssignments.reduce((sum, a) => sum + a.score, 0) / completedAssignments.length)
                    : 0;
                  
                  return (
                    <tr key={student.student_id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="p-3">
                        <div>
                          <div className="font-medium text-slate-800">{student.student_name}</div>
                        </div>
                      </td>
                      <td className="p-3 text-slate-600">{student.grade_level}</td>
                      {student.assignments.map((assignment) => (
                        <td key={assignment.assignment_id} className="text-center p-3">
                          {assignment.submitted ? (
                            <Badge 
                              variant={assignment.score >= 80 ? 'default' : assignment.score >= 60 ? 'secondary' : 'destructive'}
                              className={assignment.score >= 80 ? 'bg-green-100 text-green-800' : assignment.score >= 60 ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'}
                            >
                              {Math.round(assignment.score)}%
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-slate-500">
                              Pending
                            </Badge>
                          )}
                        </td>
                      ))}
                      <td className="text-center p-3">
                        <Badge 
                          variant={average >= 80 ? 'default' : average >= 60 ? 'secondary' : 'destructive'}
                          className={average >= 80 ? 'bg-green-100 text-green-800' : average >= 60 ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'}
                        >
                          {average}%
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Student Dashboard
function StudentDashboard({ user }) {
  const [assignments, setAssignments] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [assignmentsRes, submissionsRes] = await Promise.all([
        axios.get(`${API}/assignments`),
        axios.get(`${API}/submissions/student/${user.id}`)
      ]);
      
      setAssignments(assignmentsRes.data);
      setSubmissions(submissionsRes.data);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getSubmissionForAssignment = (assignmentId) => {
    return submissions.find(sub => sub.assignment_id === assignmentId);
  };

  const pendingAssignments = assignments.filter(assignment => 
    !getSubmissionForAssignment(assignment.id)
  );
  
  const completedAssignments = assignments.filter(assignment => 
    getSubmissionForAssignment(assignment.id)
  );

  if (selectedAssignment) {
    return (
      <AssignmentView 
        assignment={selectedAssignment} 
        onBack={() => setSelectedAssignment(null)}
        onSubmit={loadData}
      />
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      <div data-testid="student-dashboard" className="space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-slate-800 mb-2">
            Welcome back, {user.username}!
          </h1>
          <p className="text-slate-600">Grade {user.grade_level} • Ready to learn?</p>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">To-Do</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-orange-600">{pendingAssignments.length}</div>
              <p className="text-sm text-slate-600 mt-1">assignments pending</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Completed</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">{completedAssignments.length}</div>
              <p className="text-sm text-slate-600 mt-1">assignments done</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Average Score</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-600">
                {submissions.length > 0 
                  ? Math.round(submissions.reduce((sum, sub) => sum + sub.score, 0) / submissions.length)
                  : 0}%
              </div>
              <p className="text-sm text-slate-600 mt-1">overall performance</p>
            </CardContent>
          </Card>
        </div>

        {/* Pending Assignments */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <span className="w-3 h-3 bg-orange-500 rounded-full mr-2"></span>
              To-Do Assignments ({pendingAssignments.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {pendingAssignments.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-slate-500 mb-2">🎉 All caught up!</p>
                <p className="text-sm text-slate-400">No pending assignments. Great work!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingAssignments.map((assignment) => (
                  <div 
                    key={assignment.id} 
                    className="flex justify-between items-center p-4 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                    onClick={() => setSelectedAssignment(assignment)}
                  >
                    <div>
                      <h3 className="font-medium text-slate-800">{assignment.title}</h3>
                      <p className="text-sm text-slate-600">
                        {assignment.questions.length} questions • Assigned {new Date(assignment.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <Button data-testid={`start-assignment-${assignment.id}`} size="sm" className="bg-blue-600 hover:bg-blue-700">
                      Start Assignment
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Completed Assignments */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <span className="w-3 h-3 bg-green-500 rounded-full mr-2"></span>
              Completed Assignments ({completedAssignments.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {completedAssignments.length === 0 ? (
              <p className="text-slate-500 text-center py-8">No completed assignments yet.</p>
            ) : (
              <div className="space-y-3">
                {completedAssignments.map((assignment) => {
                  const submission = getSubmissionForAssignment(assignment.id);
                  return (
                    <div key={assignment.id} className="flex justify-between items-center p-4 border border-slate-200 rounded-lg">
                      <div>
                        <h3 className="font-medium text-slate-800">{assignment.title}</h3>
                        <p className="text-sm text-slate-600">
                          Submitted {new Date(submission.submitted_at).toLocaleDateString()}
                        </p>
                      </div>
                      <Badge 
                        variant={submission.score >= 80 ? 'default' : submission.score >= 60 ? 'secondary' : 'destructive'}
                        className={submission.score >= 80 ? 'bg-green-100 text-green-800' : submission.score >= 60 ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'}
                      >
                        {Math.round(submission.score)}%
                      </Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// Assignment View Component
function AssignmentView({ assignment, onBack, onSubmit }) {
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(null);

  const handleAnswerChange = (questionId, answer) => {
    setAnswers({
      ...answers,
      [questionId]: answer
    });
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const formattedAnswers = Object.entries(answers).map(([questionId, answer]) => ({
        question_id: questionId,
        answer: answer
      }));

      const response = await axios.post(`${API}/submissions`, {
        assignment_id: assignment.id,
        answers: formattedAnswers
      });
      
      setSubmitted(true);
      setScore(response.data.score);
      onSubmit();
    } catch (error) {
      console.error('Error submitting assignment:', error);
      alert('Failed to submit assignment. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const allQuestionsAnswered = assignment.questions.every(q => answers[q.id]);

  if (submitted) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-8">
        <Card className="text-center">
          <CardHeader>
            <CardTitle className="text-green-600">Assignment Submitted!</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-6xl mb-4">🎉</div>
            <p className="text-xl">Your score: <strong>{Math.round(score)}%</strong></p>
            <p className="text-slate-600">Great job completing the assignment!</p>
            <Button data-testid="return-dashboard-btn" onClick={onBack} className="bg-blue-600 hover:bg-blue-700">
              Return to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      <div data-testid="assignment-view" className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Button data-testid="back-to-dashboard-btn" variant="ghost" onClick={onBack} className="mb-4">
              ← Back to Dashboard
            </Button>
            <h1 className="text-2xl font-bold text-slate-800">{assignment.title}</h1>
            <p className="text-slate-600">
              {assignment.content_type === 'reading_comprehension' ? 'Reading Comprehension' : 'Quiz'} • {assignment.questions.length} questions
            </p>
          </div>
          <div className="text-right">
            <div className="text-sm text-slate-500">
              Progress: {Object.keys(answers).length} / {assignment.questions.length}
            </div>
            <div className="w-32 bg-slate-200 rounded-full h-2 mt-1">
              <div 
                className="bg-blue-600 h-2 rounded-full transition-all"
                style={{ width: `${(Object.keys(answers).length / assignment.questions.length) * 100}%` }}
              ></div>
            </div>
          </div>
        </div>

        {assignment.story && (
          <Card className="bg-blue-50">
            <CardHeader>
              <CardTitle className="text-blue-800">Reading Passage</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-white p-6 rounded border">
                <h2 className="text-xl font-bold mb-4 text-slate-800">{assignment.story.title}</h2>
                <div className="prose prose-sm max-w-none text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {assignment.story.content}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardContent className="space-y-8 p-8">
            {assignment.questions.map((question, index) => (
              <div key={question.id} className="border-b border-slate-200 pb-6 last:border-b-0 last:pb-0">
                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                    <span className="text-sm font-medium text-blue-600">{index + 1}</span>
                  </div>
                  <div className="flex-1 space-y-4">
                    <div>
                      <Badge 
                        variant={question.type === 'multiple_choice' ? 'default' : question.type === 'true_false' ? 'secondary' : 'outline'}
                        className="mb-2"
                      >
                        {question.type.replace('_', ' ')}
                      </Badge>
                      <h3 className="text-lg font-medium text-slate-800">{question.question}</h3>
                    </div>
                    
                    {question.type === 'multiple_choice' && (
                      <div className="space-y-2">
                        {question.options.map((option) => (
                          <div key={option} className="flex items-center space-x-2">
                            <input
                              type="radio"
                              id={`${question.id}-${option}`}
                              name={question.id}
                              value={option.charAt(0)}
                              checked={answers[question.id] === option.charAt(0)}
                              onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                              className="w-4 h-4 text-blue-600"
                            />
                            <Label htmlFor={`${question.id}-${option}`} className="text-slate-700 cursor-pointer">
                              {option}
                            </Label>
                          </div>
                        ))}
                      </div>
                    )}
                    
                    {question.type === 'true_false' && (
                      <div className="space-y-2">
                        <div className="flex items-center space-x-2">
                          <input
                            type="radio"
                            id={`${question.id}-true`}
                            name={question.id}
                            value="true"
                            checked={answers[question.id] === 'true'}
                            onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                            className="w-4 h-4 text-blue-600"
                          />
                          <Label htmlFor={`${question.id}-true`} className="text-slate-700 cursor-pointer">
                            True
                          </Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <input
                            type="radio"
                            id={`${question.id}-false`}
                            name={question.id}
                            value="false"
                            checked={answers[question.id] === 'false'}
                            onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                            className="w-4 h-4 text-blue-600"
                          />
                          <Label htmlFor={`${question.id}-false`} className="text-slate-700 cursor-pointer">
                            False
                          </Label>
                        </div>
                      </div>
                    )}
                    
                    {question.type === 'fill_blank' && (
                      <Input
                        data-testid={`fill-blank-${question.id}`}
                        value={answers[question.id] || ''}
                        onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                        placeholder="Enter your answer here"
                        className="max-w-md"
                      />
                    )}
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button 
            data-testid="submit-assignment-btn"
            onClick={handleSubmit}
            disabled={!allQuestionsAnswered || loading}
            className="bg-green-600 hover:bg-green-700"
            size="lg"
          >
            {loading ? 'Submitting...' : 'Submit Assignment'}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default App;