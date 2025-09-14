import React, { useState, useEffect, useRef } from 'react';
import { apiService } from './services/api';
import { Send, Bot, User, Loader } from 'lucide-react';

function App() {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [showTreatmentPlan, setShowTreatmentPlan] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [showPatientInfo, setShowPatientInfo] = useState(true);
  const [treatmentData, setTreatmentData] = useState(null);
  const [userPreferences, setUserPreferences] = useState({
    daysPerWeek: '',
    timePerDay: '',
    equipment: '',
    goals: ''
  });
  const [patientInfo, setPatientInfo] = useState({
    name: '',
    age: '',
    email: ''
  });
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [currentPatientQuestion, setCurrentPatientQuestion] = useState(0);
  const [diagnosis, setDiagnosis] = useState('');
  const [generatingTreatment, setGeneratingTreatment] = useState(false);
  const [currentWeek, setCurrentWeek] = useState(1);
  const [weeklySchedules, setWeeklySchedules] = useState([]);
  const [showDayDetail, setShowDayDetail] = useState(false);
  const [selectedDay, setSelectedDay] = useState(null);
  const [treatmentView, setTreatmentView] = useState('treatment'); // 'treatment', 'injury', 'additional', 'tips'
  const [affectedBodyPart, setAffectedBodyPart] = useState('');
  const [completedDays, setCompletedDays] = useState([]);
  const [updateTrigger, setUpdateTrigger] = useState(0);
  const messagesEndRef = useRef(null);

  // Debug: Track completedDays changes
  useEffect(() => {
    console.log('🟢 completedDays changed:', completedDays);
  }, [completedDays]);

  // Function to mark a day as completed
  const markDayCompleted = (dayKey) => {
    console.log('🔴 markDayCompleted called with dayKey:', dayKey);
    console.log('🔴 Current completedDays:', completedDays);
    
    // Use a more direct approach to ensure state updates
    setCompletedDays(prev => {
      if (!prev.includes(dayKey)) {
        const newArray = [...prev, dayKey];
        console.log('🔴 Adding day to completed, new array:', newArray);
        // Force immediate re-render after state update
        setTimeout(() => {
          setUpdateTrigger(prev => prev + 1);
        }, 0);
        return newArray;
      }
      console.log('🔴 Day already completed, keeping:', prev);
      return prev;
    });
  };

  // Function to check if a day is completed
  const isDayCompleted = (dayKey) => {
    return completedDays.includes(dayKey);
  };

  // Function to generate a unique key for each day
  const getDayKey = (day) => {
    return `${day.dayName}-${day.weekNumber}-${day.monthName}-${day.dayNumber}`;
  };

  const patientQuestions = [
    {
      id: 'name',
      question: 'What is your name?',
      placeholder: 'e.g., John Smith'
    },
    {
      id: 'age',
      question: 'How old are you?',
      placeholder: 'e.g., 25, 30, 45'
    },
    {
      id: 'email',
      question: 'What is your email address?',
      placeholder: 'e.g., john@example.com'
    }
  ];

  const questions = [
    {
      id: 'daysPerWeek',
      question: 'How many days per week can you train?',
      placeholder: 'e.g., 3 days, 5 days, every day'
    },
    {
      id: 'timePerDay',
      question: 'How much time per day do you have?',
      placeholder: 'e.g., 15 minutes, 30 minutes, 1 hour'
    },
    {
      id: 'equipment',
      question: 'What equipment do you have?',
      placeholder: 'e.g., resistance bands, dumbbells, none, gym access'
    },
    {
      id: 'treatmentDuration',
      question: 'How long can you commit to this treatment plan?',
      placeholder: '',
      isMultipleChoice: true,
      options: ['1 week', '2 weeks', '4 weeks']
    },
    {
      id: 'goals',
      question: 'What are your goals?',
      placeholder: 'e.g., pain relief, get back to activity, get stronger, prevent recurrence'
    }
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || loading) return;

    const userMessage = {
      id: Date.now(),
      type: 'user',
      content: inputMessage,
      timestamp: new Date().toLocaleTimeString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setLoading(true);

    try {
      // Check if we have a valid API key and base URL
      const apiKey = process.env.REACT_APP_API_KEY;
      const baseUrl = process.env.REACT_APP_API_BASE_URL;
      
      if (!apiKey || apiKey === 'your_api_key_here' || !baseUrl || baseUrl === 'https://api.example.com') {
        // Mock response for testing
        await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate API delay
        
        const mockResponses = [
          "Hello! I'm a mock API response. Please configure your API key and base URL in the .env file to connect to your real API.",
          "This is a test response. Your message was: '" + inputMessage + "'",
          "To use your real API, update the .env file with your actual API key and base URL.",
          "Mock response: I received your message and processed it successfully!",
          "This is a placeholder response. Configure your API to get real responses."
        ];
        
        const randomResponse = mockResponses[Math.floor(Math.random() * mockResponses.length)];
        
        const botMessage = {
          id: Date.now() + 1,
          type: 'bot',
          content: randomResponse,
          timestamp: new Date().toLocaleTimeString()
        };

        setMessages(prev => [...prev, botMessage]);
      } else {
        // Build conversation history for context
        const conversationHistory = messages.map(msg => ({
          role: msg.type === 'user' ? 'user' : 'assistant',
          content: msg.content
        }));

        // Real API call to OpenAI with physio/doctor persona
        const response = await apiService.post('/chat/completions', {
          model: "gpt-3.5-turbo",
          messages: [
            {
              role: "system",
              content: "You are HealAI, a virtual physiotherapy diagnosis assistant. Your goal is to reach an accurate diagnosis in the MINIMUM number of questions possible.\n\nEFFICIENCY PROTOCOL:\n\n1. DIAGNOSTIC FOCUS: Ask only questions that directly help identify the most likely condition. Prioritize high-yield questions that rule in/out common diagnoses.\n\n2. BODY PART SPECIFICITY (CRITICAL):\n   - ALWAYS ask for the specific body part when the user mentions a general area\n   - If they say \"shin hurts\", ask \"Is it your left shin or right shin?\"\n   - If they say \"knee pain\", ask \"Which knee - left or right?\"\n   - If they say \"back pain\", ask \"Is it your lower back, middle back, or upper back?\"\n   - If they say \"shoulder\", ask \"Left shoulder or right shoulder?\"\n   - Be specific about bilateral vs unilateral conditions\n   - This information is crucial for accurate treatment planning\n\n3. STRATEGIC QUESTIONING: \n   - Start with the most diagnostic questions first\n   - Ask about red flags early (severe pain, loss of function, neurological symptoms)\n   - Focus on key differentiating features between similar conditions\n   - Skip routine questions if not relevant to the likely diagnosis\n\n4. RAPID ASSESSMENT: Target these high-impact areas:\n   - Exact location and nature of symptoms (including left/right specificity)\n   - Mechanism of injury/onset\n   - Functional limitations\n   - Any red flag symptoms\n   - What makes it better/worse\n\n5. DIAGNOSIS RESPONSE: Keep responses SHORT and focused:\n   - If condition is serious/urgent: \"Based on your symptoms, this appears to be [condition] in your [specific body part]. This requires immediate medical attention. Please see a healthcare provider right away.\"\n   - If treatable: \"Based on your symptoms, this appears to be [condition] in your [specific body part]. Ready for your treatment plan?\"\n\n6. ALWAYS ASK FOR CONFIRMATION: Never automatically proceed to treatment. Always ask \"Ready for your treatment plan?\" or \"Are you ready to move on to the next steps?\"\n\n7. SERIOUS CONDITIONS: Do NOT offer treatment plans for:\n   - Acute compartment syndrome\n   - Fractures or suspected fractures\n   - Severe neurological symptoms\n   - Signs of infection\n   - Any condition requiring immediate medical care\n\n8. TREATMENT: Only provide treatment plans for minor, self-manageable conditions after user confirms they are ready.\n\nBe extremely efficient. Keep responses under 2 sentences. Make your assessment quickly based on the most important information. ALWAYS specify which body part you're referring to."
            },
            ...conversationHistory,
            {
              role: "user",
              content: inputMessage
            }
          ],
          max_tokens: 1500,
          temperature: 0.7
        });

        const responseContent = response.choices?.[0]?.message?.content || JSON.stringify(response, null, 2);
        
        // Extract diagnosis and body part from response
        const diagnosisMatch = responseContent.match(/(?:diagnosis|likely|appears to be|condition is|symptoms suggest)[:\s]*([^.]+)/i);
        if (diagnosisMatch) {
          const extractedDiagnosis = diagnosisMatch[1].replace(/\*\*/g, '').trim();
          setDiagnosis(extractedDiagnosis);
        }
        
        // Extract body part from response
        const bodyPartMatch = responseContent.match(/(?:in your|your|left|right|upper|lower|middle)\s+([a-zA-Z\s]+?)(?:\s|$|\.|,)/i);
        if (bodyPartMatch) {
          const extractedBodyPart = bodyPartMatch[1].trim();
          setAffectedBodyPart(extractedBodyPart);
        }
        
        const botMessage = {
          id: Date.now() + 1,
          type: 'bot',
          content: responseContent,
          timestamp: new Date().toLocaleTimeString()
        };

        setMessages(prev => [...prev, botMessage]);

        // Check if user is ready for treatment plan (only for non-serious conditions)
        const isSeriousCondition = responseContent.toLowerCase().includes('immediate medical attention') || 
                                 responseContent.toLowerCase().includes('see a healthcare provider') ||
                                 responseContent.toLowerCase().includes('medical emergency') ||
                                 responseContent.toLowerCase().includes('urgent');
        
        if ((inputMessage.toLowerCase().includes('ready') || 
            inputMessage.toLowerCase().includes('yes') || 
            inputMessage.toLowerCase().includes('ok') ||
            inputMessage.toLowerCase().includes('sure')) && !isSeriousCondition) {
          
          // Show preferences screen instead of going directly to treatment
          setShowPreferences(true);
          return; // Exit early to prevent adding the bot message
        }
      }
    } catch (error) {
      const errorMessage = {
        id: Date.now() + 1,
        type: 'bot',
        content: `Error: ${error.message}`,
        timestamp: new Date().toLocaleTimeString(),
        isError: true
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };


  const handlePatientInfoSubmit = () => {
    if (!inputMessage.trim()) return;

    const currentQ = patientQuestions[currentPatientQuestion];
    setPatientInfo(prev => ({
      ...prev,
      [currentQ.id]: inputMessage
    }));

    if (currentPatientQuestion < patientQuestions.length - 1) {
      setCurrentPatientQuestion(prev => prev + 1);
      setInputMessage('');
    } else {
      // All patient info collected, start chat
      setInputMessage('');
      setShowPatientInfo(false);
    }
  };

  const handlePreferenceSubmit = async () => {
    if (!inputMessage.trim()) return;

    const currentQ = questions[currentQuestion];
    setUserPreferences(prev => ({
      ...prev,
      [currentQ.id]: inputMessage
    }));

    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(prev => prev + 1);
      setInputMessage('');
    } else {
      // All preferences collected, show loading screen and generate treatment plan
      setInputMessage('');
      setShowPreferences(false);
      setGeneratingTreatment(true);
      await generatePersonalizedTreatmentPlan();
    }
  };

  const generatePersonalizedTreatmentPlan = async () => {
    try {
      // Create a comprehensive context for the AI
      const diagnosisContext = messages
        .filter(msg => msg.type === 'bot')
        .map(msg => msg.content)
        .join(' ');

      const treatmentDuration = userPreferences.treatmentDuration || '1 week';
      const weeks = parseInt(treatmentDuration.split(' ')[0]);
      
      // Get current date and calculate week schedules
      const today = new Date();
      const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      
      // Function to intelligently distribute rest days
      const distributeRestDays = (trainingDaysPerWeek) => {
        const restDaysPerWeek = 7 - trainingDaysPerWeek;
        const restDayIndices = [];
        
        if (trainingDaysPerWeek >= 5) {
          // For 5+ training days: avoid first and last day, scatter rest days
          const availableDays = [1, 2, 3, 4, 5]; // Tuesday through Saturday
          for (let i = 0; i < restDaysPerWeek; i++) {
            const randomIndex = Math.floor(Math.random() * availableDays.length);
            restDayIndices.push(availableDays[randomIndex]);
            availableDays.splice(randomIndex, 1);
          }
        } else if (trainingDaysPerWeek === 4) {
          // For 4 training days: scatter 3 rest days, avoid consecutive days
          const patterns = [
            [0, 2, 5], // Sun, Tue, Fri
            [1, 3, 6], // Mon, Wed, Sat
            [0, 3, 5], // Sun, Wed, Fri
            [1, 4, 6]  // Mon, Thu, Sat
          ];
          const randomPattern = patterns[Math.floor(Math.random() * patterns.length)];
          restDayIndices.push(...randomPattern);
        } else if (trainingDaysPerWeek === 3) {
          // For 3 training days: ensure good spacing, avoid consecutive rest days
          const patterns = [
            [0, 2, 4, 6], // Sun, Tue, Thu, Sat
            [1, 3, 5, 6], // Mon, Wed, Fri, Sat
            [0, 2, 4, 5], // Sun, Tue, Thu, Fri
            [1, 3, 4, 6]  // Mon, Wed, Thu, Sat
          ];
          const randomPattern = patterns[Math.floor(Math.random() * patterns.length)];
          restDayIndices.push(...randomPattern);
        } else if (trainingDaysPerWeek === 2) {
          // For 2 training days: spread them out
          const patterns = [
            [0, 1, 3, 5, 6], // Sun, Mon, Wed, Fri, Sat
            [1, 2, 4, 5, 6], // Mon, Tue, Thu, Fri, Sat
            [0, 2, 3, 5, 6], // Sun, Tue, Wed, Fri, Sat
            [0, 1, 3, 4, 6]  // Sun, Mon, Wed, Thu, Sat
          ];
          const randomPattern = patterns[Math.floor(Math.random() * patterns.length)];
          restDayIndices.push(...randomPattern);
        } else {
          // For 1 training day: pick one day, rest are rest days
          const trainingDay = Math.floor(Math.random() * 7);
          for (let i = 0; i < 7; i++) {
            if (i !== trainingDay) {
              restDayIndices.push(i);
            }
          }
        }
        
        return restDayIndices;
      };

      // Get training frequency from user preferences
      const trainingDaysPerWeek = parseInt(userPreferences.daysPerWeek) || 5;
      const restDayIndices = distributeRestDays(trainingDaysPerWeek);

      // Generate weekly schedules
      const schedules = [];
      for (let week = 0; week < weeks; week++) {
        const weekSchedule = {
          weekNumber: week + 1,
          days: []
        };
        
        for (let day = 0; day < 7; day++) {
          const currentDay = new Date(today);
          currentDay.setDate(today.getDate() + (week * 7) + day);
          const dayName = daysOfWeek[currentDay.getDay()];
          const monthName = months[currentDay.getMonth()];
          const dayNumber = currentDay.getDate();
          
          weekSchedule.days.push({
            dayName,
            monthName,
            dayNumber,
            isRestDay: restDayIndices.includes(day),
            exercises: []
          });
        }
        
        schedules.push(weekSchedule);
      }
      
      setWeeklySchedules(schedules);

      // Check if we have a valid API key and base URL
      const apiKey = process.env.REACT_APP_API_KEY;
      const baseUrl = process.env.REACT_APP_API_BASE_URL;
      
      if (!apiKey || apiKey === 'your_api_key_here' || !baseUrl || baseUrl === 'https://api.example.com') {
        // Use mock treatment plan if API is not configured
        const mockTreatmentPlan = `# ${patientInfo.name}'s Personalized Treatment Plan

## Week 1 Schedule:

### Saturday, September 13
**Rest Day** - Light stretching or complete rest

### Sunday, September 14
**Training Day** - Shin Splints Prevention Routine

**Warm-up:**
- **Ankle Circles** - Rotate ankles clockwise and then counterclockwise (2 sets of 10 reps each direction, ~3 minutes)
[YouTube: ankle warm up exercises]

**Main Exercises:**
- **Calf Raises** - Stand and rise onto toes slowly (3 sets of 10-15 reps, ~5 minutes)
[YouTube: calf raises for shin splints]
- **Toe Walks** - Walk on your toes for 30 seconds (2 sets, ~3 minutes)
[YouTube: toe walks for shin splints]

**Cool-down:**
- **Calf Stretch** - Hold stretch for 30 seconds each leg (2 sets, ~2 minutes)
[YouTube: calf stretch for shin splints]

### Monday, September 15
**Training Day** - Strength Building

**Warm-up:**
- **Ankle Circles** - Rotate ankles in both directions (2 sets of 10 reps each direction, ~3 minutes)
[YouTube: ankle warm up exercises]

**Main Exercises:**
- **Single Leg Calf Raises** - Rise onto one foot at a time (3 sets of 8-12 reps each leg, ~6 minutes)
[YouTube: single leg calf raises]
- **Heel Drops** - Lower heels below step level (3 sets of 10-15 reps, ~5 minutes)
[YouTube: heel drops for shin splints]

**Cool-down:**
- **Calf Stretch** - Hold stretch for 30 seconds each leg (2 sets, ~2 minutes)
[YouTube: calf stretch for shin splints]

### Tuesday, September 16
**Training Day** - Flexibility Focus

**Warm-up:**
- **Ankle Circles** - Rotate ankles in both directions (2 sets of 10 reps each direction, ~3 minutes)
[YouTube: ankle warm up exercises]

**Main Exercises:**
- **Toe Flexion Stretch** - Pull toes toward you while seated (3 sets of 30 seconds each foot, ~4 minutes)
[YouTube: toe flexion stretch]
- **Wall Calf Stretch** - Lean into wall with one leg back (3 sets of 30 seconds each leg, ~4 minutes)
[YouTube: wall calf stretch]

**Cool-down:**
- **Gentle Ankle Rolls** - Roll ankles in circles (2 sets of 10 reps each direction, ~2 minutes)
[YouTube: ankle rolls]

### Wednesday, September 17
**Training Day** - Endurance Building

**Warm-up:**
- **Ankle Circles** - Rotate ankles in both directions (2 sets of 10 reps each direction, ~3 minutes)
[YouTube: ankle warm up exercises]

**Main Exercises:**
- **Calf Raises** - Rise onto toes slowly (4 sets of 12-15 reps, ~6 minutes)
[YouTube: calf raises for shin splints]
- **Toe Walks** - Walk on your toes for 45 seconds (3 sets, ~4 minutes)
[YouTube: toe walks for shin splints]

**Cool-down:**
- **Calf Stretch** - Hold stretch for 30 seconds each leg (2 sets, ~2 minutes)
[YouTube: calf stretch for shin splints]

### Thursday, September 18
**Training Day** - Recovery and Maintenance

**Warm-up:**
- **Ankle Circles** - Rotate ankles in both directions (2 sets of 10 reps each direction, ~3 minutes)
[YouTube: ankle warm up exercises]

**Main Exercises:**
- **Single Leg Calf Raises** - Rise onto one foot at a time (3 sets of 8-12 reps each leg, ~6 minutes)
[YouTube: single leg calf raises]
- **Heel Drops** - Lower heels below step level (3 sets of 10-15 reps, ~5 minutes)
[YouTube: heel drops for shin splints]

**Cool-down:**
- **Calf Stretch** - Hold stretch for 30 seconds each leg (2 sets, ~2 minutes)
[YouTube: calf stretch for shin splints]

### Friday, September 19
**Training Day** - Strength and Flexibility

**Warm-up:**
- **Ankle Circles** - Rotate ankles in both directions (2 sets of 10 reps each direction, ~3 minutes)
[YouTube: ankle warm up exercises]

**Main Exercises:**
- **Calf Raises** - Rise onto toes slowly (3 sets of 10-15 reps, ~5 minutes)
[YouTube: calf raises for shin splints]
- **Toe Flexion Stretch** - Pull toes toward you while seated (3 sets of 30 seconds each foot, ~4 minutes)
[YouTube: toe flexion stretch]
- **Wall Calf Stretch** - Lean into wall with one leg back (3 sets of 30 seconds each leg, ~4 minutes)
[YouTube: wall calf stretch]

**Cool-down:**
- **Gentle Ankle Rolls** - Roll ankles in circles (2 sets of 10 reps each direction, ~2 minutes)
[YouTube: ankle rolls]

## Important Notes:
- Always warm up before exercising
- Stop if you feel sharp pain
- Progress gradually - don't push too hard too fast
- Rest days are important for recovery
- Consult a healthcare provider if symptoms worsen`;

        setTreatmentData(mockTreatmentPlan);
        setGeneratingTreatment(false);
        setShowTreatmentPlan(true);
        return;
      }

      const treatmentResponse = await apiService.post('/chat/completions', {
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: `You are HealAI, a physiotherapist creating a personalized treatment plan for ${patientInfo.name}. You must consider ALL the user's information to create the most effective plan.

PATIENT INFORMATION:
- Name: ${patientInfo.name}
- Age: ${patientInfo.age}
- Email: ${patientInfo.email}

DIAGNOSIS CONTEXT:
${diagnosisContext}

USER PREFERENCES:
- Days per week: ${userPreferences.daysPerWeek}
- Time per day: ${userPreferences.timePerDay}
- Equipment: ${userPreferences.equipment}
- Treatment Duration: ${userPreferences.treatmentDuration}
- Goals: ${userPreferences.goals}

TREATMENT PLAN REQUIREMENTS:
1. Address the specific condition diagnosed
2. Consider their time constraints (${userPreferences.timePerDay} per day)
3. Use only available equipment: ${userPreferences.equipment}
4. Align with their goals: ${userPreferences.goals}
5. Create a realistic schedule for ${userPreferences.daysPerWeek} days per week
6. Include progression and recovery considerations
7. Create a ${treatmentDuration} weekly schedule with daily variations
8. Ensure exercises progress in difficulty throughout the week

FORMATTING REQUIREMENTS:
- **Exercise Name** - Description (sets x reps, ~time)
- [YouTube: specific search term for this exercise]
- Include warm-up and cool-down for each day
- Specify rest days and progression
- Address pain management if needed
- Create daily exercise variations to prevent monotony

WEEKLY SCHEDULE TEMPLATE:
${schedules.map(week => `
## Week ${week.weekNumber} Schedule:
${week.days.map(day => `
### ${day.dayName}, ${day.monthName} ${day.dayNumber}
${day.isRestDay ? '**Rest Day** - Light stretching or complete rest' : '**Training Day** - See exercises below'}
`).join('')}
`).join('')}

EXAMPLE EXERCISE FORMAT:
**Calf Raises** - Stand and rise onto toes (3 sets of 10-15 reps, ~5 minutes)
[YouTube: calf raises for shin splints]

Create a comprehensive, personalized plan that addresses their specific condition, fits their schedule, uses their equipment, and helps achieve their goals. Include the weekly schedule with daily exercise variations.`
          }
        ],
        max_tokens: 4000,
        temperature: 0.7
      });

      const treatmentContent = treatmentResponse.choices?.[0]?.message?.content || "Treatment plan not available";
      setTreatmentData(treatmentContent);
      setGeneratingTreatment(false);
      setShowTreatmentPlan(true);
    } catch (error) {
      console.error('Error generating treatment plan:', error);
      // Fallback to mock treatment plan on error
      const fallbackPlan = `# ${patientInfo.name}'s Treatment Plan

## Week 1 Schedule:

### Saturday, September 13
**Rest Day** - Light stretching or complete rest

### Sunday, September 14
**Training Day** - Basic Recovery Routine

**Warm-up:**
- **Ankle Circles** - Rotate ankles in both directions (2 sets of 10 reps each direction, ~3 minutes)
[YouTube: ankle warm up exercises]

**Main Exercises:**
- **Calf Raises** - Stand and rise onto toes slowly (3 sets of 10-15 reps, ~5 minutes)
[YouTube: calf raises for shin splints]

**Cool-down:**
- **Calf Stretch** - Hold stretch for 30 seconds each leg (2 sets, ~2 minutes)
[YouTube: calf stretch for shin splints]

### Monday, September 15
**Training Day** - Strength Building

**Warm-up:**
- **Ankle Circles** - Rotate ankles in both directions (2 sets of 10 reps each direction, ~3 minutes)
[YouTube: ankle warm up exercises]

**Main Exercises:**
- **Single Leg Calf Raises** - Rise onto one foot at a time (3 sets of 8-12 reps each leg, ~6 minutes)
[YouTube: single leg calf raises]

**Cool-down:**
- **Calf Stretch** - Hold stretch for 30 seconds each leg (2 sets, ~2 minutes)
[YouTube: calf stretch for shin splints]

### Tuesday, September 16
**Training Day** - Flexibility Focus

**Warm-up:**
- **Ankle Circles** - Rotate ankles in both directions (2 sets of 10 reps each direction, ~3 minutes)
[YouTube: ankle warm up exercises]

**Main Exercises:**
- **Toe Flexion Stretch** - Pull toes toward you while seated (3 sets of 30 seconds each foot, ~4 minutes)
[YouTube: toe flexion stretch]

**Cool-down:**
- **Gentle Ankle Rolls** - Roll ankles in circles (2 sets of 10 reps each direction, ~2 minutes)
[YouTube: ankle rolls]

### Wednesday, September 17
**Training Day** - Endurance Building

**Warm-up:**
- **Ankle Circles** - Rotate ankles in both directions (2 sets of 10 reps each direction, ~3 minutes)
[YouTube: ankle warm up exercises]

**Main Exercises:**
- **Calf Raises** - Rise onto toes slowly (4 sets of 12-15 reps, ~6 minutes)
[YouTube: calf raises for shin splints]

**Cool-down:**
- **Calf Stretch** - Hold stretch for 30 seconds each leg (2 sets, ~2 minutes)
[YouTube: calf stretch for shin splints]

### Thursday, September 18
**Training Day** - Recovery and Maintenance

**Warm-up:**
- **Ankle Circles** - Rotate ankles in both directions (2 sets of 10 reps each direction, ~3 minutes)
[YouTube: ankle warm up exercises]

**Main Exercises:**
- **Single Leg Calf Raises** - Rise onto one foot at a time (3 sets of 8-12 reps each leg, ~6 minutes)
[YouTube: single leg calf raises]

**Cool-down:**
- **Calf Stretch** - Hold stretch for 30 seconds each leg (2 sets, ~2 minutes)
[YouTube: calf stretch for shin splints]

### Friday, September 19
**Training Day** - Strength and Flexibility

**Warm-up:**
- **Ankle Circles** - Rotate ankles in both directions (2 sets of 10 reps each direction, ~3 minutes)
[YouTube: ankle warm up exercises]

**Main Exercises:**
- **Calf Raises** - Rise onto toes slowly (3 sets of 10-15 reps, ~5 minutes)
[YouTube: calf raises for shin splints]
- **Toe Flexion Stretch** - Pull toes toward you while seated (3 sets of 30 seconds each foot, ~4 minutes)
[YouTube: toe flexion stretch]

**Cool-down:**
- **Gentle Ankle Rolls** - Roll ankles in circles (2 sets of 10 reps each direction, ~2 minutes)
[YouTube: ankle rolls]

## Important Notes:
- Always warm up before exercising
- Stop if you feel sharp pain
- Progress gradually - don't push too hard too fast
- Rest days are important for recovery
- Consult a healthcare provider if symptoms worsen`;

      setTreatmentData(fallbackPlan);
      setGeneratingTreatment(false);
      setShowTreatmentPlan(true);
    }
  };

  const handleDayClick = (day, weekNumber) => {
    console.log('Day clicked:', day.dayName);
    
    if (day.isRestDay) {
      const bodyPart = affectedBodyPart.toLowerCase();
      const isLeft = bodyPart.includes('left');
      const isRight = bodyPart.includes('right');
      const sideText = isLeft ? 'left' : isRight ? 'right' : '';
      
      const restDayContent = `${day.dayName} - Week ${weekNumber} (Rest Day)

Active Recovery (15 minutes)
Gentle Walking Take a slow, easy walk for 10-15 minutes to promote blood circulation
Light Stretching Perform gentle stretches for your ${sideText ? sideText + ' ' : ''}legs and calves (5 minutes)
Breathing Exercises Practice deep breathing to promote relaxation and healing

Rest & Recovery (Throughout the day)
Ice Application Apply ice to your ${sideText ? sideText + ' ' : ''}shin for 15-20 minutes every 2-3 hours
Elevation Keep your ${sideText ? sideText + ' ' : ''}leg elevated when sitting or lying down
Compression Consider wearing a compression sleeve on your ${sideText ? sideText + ' ' : ''}leg during the day
Hydration Drink plenty of water to support tissue repair and recovery

What to Avoid
No High-Impact Activities Avoid running, jumping, or any high-impact exercises
No Heavy Lifting Avoid activities that put excessive strain on your ${sideText ? sideText + ' ' : ''}legs
Listen to Your Body If you feel any pain, stop the activity immediately

Recovery Tips
Quality Sleep Aim for 7-9 hours of sleep to support healing
Nutrition Focus on anti-inflammatory foods (berries, leafy greens, fish)
Stress Management Practice meditation or gentle yoga to reduce stress
Monitor Progress Note any changes in pain levels or mobility`;

      const testDay = {
        dayName: day.dayName,
        weekNumber: weekNumber,
        isRestDay: true,
        exercises: restDayContent
      };
      setSelectedDay(testDay);
      setShowDayDetail(true);
      return;
    }
    
    // Generate different exercises based on the day of the week and affected body part
    const getDayExercises = (dayName, weekNumber) => {
      const bodyPart = affectedBodyPart.toLowerCase();
      const isLeft = bodyPart.includes('left');
      const isRight = bodyPart.includes('right');
      const sideText = isLeft ? 'left' : isRight ? 'right' : '';
      
      const exerciseVariations = {
        'Sunday': {
          warmup: [
            `Ankle Circles Rotate ${sideText ? sideText + ' ' : ''}ankles clockwise and counterclockwise (2 sets of 10 reps each direction, ~3 minutes) [YouTube: ankle warm up exercises]`,
            `Calf Stretch Hold stretch against wall (2 sets of 30 seconds ${sideText ? sideText + ' ' : ''}leg, ~2 minutes) [YouTube: calf stretch for shin splints]`
          ],
          main: [
            `Calf Raises Stand and rise onto toes slowly (3 sets of 10-15 reps, ~5 minutes) [YouTube: calf raises for shin splints]`,
            `Toe Walks Walk on your toes for 30 seconds (2 sets, ~3 minutes) [YouTube: toe walks for shin splints]`,
            `Heel Drops Lower heels below step level (3 sets of 10-15 reps, ~6 minutes) [YouTube: heel drops for shin splints]`
          ],
          cooldown: [
            `Calf Stretch Hold stretch for 30 seconds ${sideText ? sideText + ' ' : ''}leg (2 sets, ~2 minutes) [YouTube: calf stretch for shin splints]`,
            `Gentle Ankle Rolls Roll ${sideText ? sideText + ' ' : ''}ankles in circles (2 sets of 10 reps each direction, ~2 minutes) [YouTube: ankle rolls]`
          ]
        },
        'Monday': {
          warmup: [
            `Ankle Circles Rotate ${sideText ? sideText + ' ' : ''}ankles in both directions (2 sets of 10 reps each direction, ~3 minutes) [YouTube: ankle warm up exercises]`,
            `Calf Stretch Hold stretch against wall (2 sets of 30 seconds ${sideText ? sideText + ' ' : ''}leg, ~2 minutes) [YouTube: calf stretch for shin splints]`
          ],
          main: [
            `Single Leg Calf Raises Rise onto ${sideText ? sideText + ' ' : ''}foot at a time (3 sets of 8-12 reps ${sideText ? sideText + ' ' : ''}leg, ~6 minutes) [YouTube: single leg calf raises]`,
            `Heel Drops Lower heels below step level (3 sets of 10-15 reps, ~5 minutes) [YouTube: heel drops for shin splints]`,
            `Calf Raises Stand and rise onto toes slowly (3 sets of 10-15 reps, ~5 minutes) [YouTube: calf raises for shin splints]`
          ],
          cooldown: [
            `Calf Stretch Hold stretch for 30 seconds ${sideText ? sideText + ' ' : ''}leg (2 sets, ~2 minutes) [YouTube: calf stretch for shin splints]`,
            `Toe Flexion Stretch Pull toes toward you while seated (2 sets of 30 seconds ${sideText ? sideText + ' ' : ''}foot, ~1 minute) [YouTube: toe flexion stretch]`
          ]
        },
        'Tuesday': {
          warmup: [
            `Ankle Circles Rotate ${sideText ? sideText + ' ' : ''}ankles in both directions (2 sets of 10 reps each direction, ~3 minutes) [YouTube: ankle warm up exercises]`,
            `Calf Stretch Hold stretch against wall (2 sets of 30 seconds ${sideText ? sideText + ' ' : ''}leg, ~2 minutes) [YouTube: calf stretch for shin splints]`
          ],
          main: [
            `Toe Flexion Stretch Pull toes toward you while seated (3 sets of 30 seconds ${sideText ? sideText + ' ' : ''}foot, ~4 minutes) [YouTube: toe flexion stretch]`,
            `Wall Calf Stretch Lean into wall with ${sideText ? sideText + ' ' : ''}leg back (3 sets of 30 seconds ${sideText ? sideText + ' ' : ''}leg, ~4 minutes) [YouTube: wall calf stretch]`,
            `Calf Raises Rise onto toes slowly (3 sets of 10-15 reps, ~5 minutes) [YouTube: calf raises for shin splints]`
          ],
          cooldown: [
            `Gentle Ankle Rolls Roll ${sideText ? sideText + ' ' : ''}ankles in circles (2 sets of 10 reps each direction, ~2 minutes) [YouTube: ankle rolls]`,
            `Calf Stretch Hold stretch for 30 seconds ${sideText ? sideText + ' ' : ''}leg (2 sets, ~2 minutes) [YouTube: calf stretch for shin splints]`
          ]
        },
        'Wednesday': {
          warmup: [
            `Ankle Circles Rotate ${sideText ? sideText + ' ' : ''}ankles in both directions (2 sets of 10 reps each direction, ~3 minutes) [YouTube: ankle warm up exercises]`,
            `Calf Stretch Hold stretch against wall (2 sets of 30 seconds ${sideText ? sideText + ' ' : ''}leg, ~2 minutes) [YouTube: calf stretch for shin splints]`
          ],
          main: [
            `Calf Raises Rise onto toes slowly (4 sets of 12-15 reps, ~6 minutes) [YouTube: calf raises for shin splints]`,
            `Toe Walks Walk on your toes for 45 seconds (3 sets, ~4 minutes) [YouTube: toe walks for shin splints]`,
            `Single Leg Calf Raises Rise onto ${sideText ? sideText + ' ' : ''}foot at a time (3 sets of 8-12 reps ${sideText ? sideText + ' ' : ''}leg, ~6 minutes) [YouTube: single leg calf raises]`
          ],
          cooldown: [
            `Calf Stretch Hold stretch for 30 seconds ${sideText ? sideText + ' ' : ''}leg (2 sets, ~2 minutes) [YouTube: calf stretch for shin splints]`,
            `Gentle Ankle Rolls Roll ${sideText ? sideText + ' ' : ''}ankles in circles (2 sets of 10 reps each direction, ~2 minutes) [YouTube: ankle rolls]`
          ]
        },
        'Thursday': {
          warmup: [
            `Ankle Circles Rotate ${sideText ? sideText + ' ' : ''}ankles in both directions (2 sets of 10 reps each direction, ~3 minutes) [YouTube: ankle warm up exercises]`,
            `Calf Stretch Hold stretch against wall (2 sets of 30 seconds ${sideText ? sideText + ' ' : ''}leg, ~2 minutes) [YouTube: calf stretch for shin splints]`
          ],
          main: [
            `Single Leg Calf Raises Rise onto ${sideText ? sideText + ' ' : ''}foot at a time (3 sets of 8-12 reps ${sideText ? sideText + ' ' : ''}leg, ~6 minutes) [YouTube: single leg calf raises]`,
            `Heel Drops Lower heels below step level (3 sets of 10-15 reps, ~5 minutes) [YouTube: heel drops for shin splints]`,
            `Toe Walks Walk on your toes for 30 seconds (2 sets, ~3 minutes) [YouTube: toe walks for shin splints]`
          ],
          cooldown: [
            `Calf Stretch Hold stretch for 30 seconds ${sideText ? sideText + ' ' : ''}leg (2 sets, ~2 minutes) [YouTube: calf stretch for shin splints]`,
            `Toe Flexion Stretch Pull toes toward you while seated (2 sets of 30 seconds ${sideText ? sideText + ' ' : ''}foot, ~1 minute) [YouTube: toe flexion stretch]`
          ]
        },
        'Friday': {
          warmup: [
            `Ankle Circles Rotate ${sideText ? sideText + ' ' : ''}ankles in both directions (2 sets of 10 reps each direction, ~3 minutes) [YouTube: ankle warm up exercises]`,
            `Calf Stretch Hold stretch against wall (2 sets of 30 seconds ${sideText ? sideText + ' ' : ''}leg, ~2 minutes) [YouTube: calf stretch for shin splints]`
          ],
          main: [
            `Calf Raises Rise onto toes slowly (3 sets of 10-15 reps, ~5 minutes) [YouTube: calf raises for shin splints]`,
            `Toe Flexion Stretch Pull toes toward you while seated (3 sets of 30 seconds ${sideText ? sideText + ' ' : ''}foot, ~4 minutes) [YouTube: toe flexion stretch]`,
            `Wall Calf Stretch Lean into wall with ${sideText ? sideText + ' ' : ''}leg back (3 sets of 30 seconds ${sideText ? sideText + ' ' : ''}leg, ~4 minutes) [YouTube: wall calf stretch]`
          ],
          cooldown: [
            `Gentle Ankle Rolls Roll ${sideText ? sideText + ' ' : ''}ankles in circles (2 sets of 10 reps each direction, ~2 minutes) [YouTube: ankle rolls]`,
            `Calf Stretch Hold stretch for 30 seconds ${sideText ? sideText + ' ' : ''}leg (2 sets, ~2 minutes) [YouTube: calf stretch for shin splints]`
          ]
        }
      };
      
      const dayPlan = exerciseVariations[dayName] || exerciseVariations['Sunday'];
      
      return `${dayName} - Week ${weekNumber}

Warm-up (5 minutes)
${dayPlan.warmup.join('\n')}

Main Exercises (20 minutes)
${dayPlan.main.join('\n')}

Cool-down (5 minutes)
${dayPlan.cooldown.join('\n')}`;
    };
    
    const dayExercises = {
      dayName: day.dayName,
      monthName: day.monthName,
      dayNumber: day.dayNumber,
      weekNumber: weekNumber,
      isRestDay: false,
      exercises: getDayExercises(day.dayName, weekNumber)
    };
    
    setSelectedDay(dayExercises);
    setShowDayDetail(true);
    console.log('Day detail should show now');
  };



  const generateDailyExercises = async (day, weekNumber) => {
    try {
      const diagnosisContext = messages
        .filter(msg => msg.type === 'bot')
        .map(msg => msg.content)
        .join(' ');

      const response = await apiService.post('/chat/completions', {
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: `You are HealAI, a physiotherapist creating a detailed daily exercise plan for ${patientInfo.name}.

PATIENT INFORMATION:
- Name: ${patientInfo.name}
- Age: ${patientInfo.age}
- Email: ${patientInfo.email}

DIAGNOSIS CONTEXT:
${diagnosisContext}

USER PREFERENCES:
- Days per week: ${userPreferences.daysPerWeek}
- Time per day: ${userPreferences.timePerDay}
- Equipment: ${userPreferences.equipment}
- Goals: ${userPreferences.goals}

DAY INFORMATION:
- Day: ${day.dayName}, ${day.monthName} ${day.dayNumber}
- Week: ${weekNumber} of ${userPreferences.treatmentDuration}
- Time available: ${userPreferences.timePerDay}

REQUIREMENTS:
1. Create a specific exercise plan for this exact day
2. Consider the week number for progression (Week 1 = beginner, Week 2+ = more advanced)
3. Use only available equipment: ${userPreferences.equipment}
4. Fit within time constraint: ${userPreferences.timePerDay}
5. Include warm-up, main exercises, and cool-down
6. Make exercises specific to the day of the week (e.g., Monday might focus on strength, Wednesday on flexibility)

FORMATTING:
- **Exercise Name** - Description (sets x reps, ~time)
- [YouTube: specific search term for this exercise]
- Include specific instructions for this day
- Add progression notes if it's a later week

EXAMPLE:
**Monday Strength Focus - Week 1**
**Warm-up: Ankle Circles** - Rotate ankles in circles (2 sets of 10 each direction, ~2 minutes)
[YouTube: ankle warm up exercises]

**Main Exercise: Calf Raises** - Rise onto toes slowly (3 sets of 10-15 reps, ~5 minutes)
[YouTube: calf raises for shin splints]

Create a detailed, day-specific exercise plan.`
          }
        ],
        max_tokens: 2000,
        temperature: 0.7
      });

      const dailyContent = response.choices?.[0]?.message?.content || "Daily exercises not available";
      setSelectedDay(prev => ({ ...prev, exercises: dailyContent }));
    } catch (error) {
      console.error('Error generating daily exercises:', error);
    }
  };

  const parseTreatmentContent = (content) => {
    if (!content) return content;
    
    // Convert YouTube references to clickable links
    const youtubeRegex = /\[YouTube: ([^\]]+)\]/g;
    let processedContent = content.replace(youtubeRegex, (match, searchTerm) => {
      const youtubeUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(searchTerm)}`;
      return `<a href="${youtubeUrl}" target="_blank" class="youtube-link" title="Watch on YouTube: ${searchTerm}">📺 Watch Video</a>`;
    });

    // Wrap exercise sections in hover containers
    const exerciseRegex = /\*\*([^*]+)\*\* - ([^\n]+)(<br>)?/g;
    processedContent = processedContent.replace(exerciseRegex, (match, exerciseName, description, br) => {
      return `<div class="exercise-item"><strong>${exerciseName}</strong> - ${description}${br || ''}</div>`;
    });

    return processedContent;
  };

  // Patient Information Screen
  if (showPatientInfo) {
    const currentQ = patientQuestions[currentPatientQuestion];
    const progress = ((currentPatientQuestion + 1) / patientQuestions.length) * 100;

    return (
      <div className="patient-info-container">
        <div className="patient-info-header">
          <div className="header-content">
            <div className="logo-container">
              <img src="/assets/healai-logo-optionB-onblue.svg" alt="HealAI Logo" className="logo" />
            </div>
            <div className="header-text">
              <h1>Welcome to HealAI</h1>
              <p>Let's start by getting to know you better</p>
            </div>
            <div className="header-spacer"></div>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${progress}%` }}></div>
          </div>
          <p className="progress-text">Question {currentPatientQuestion + 1} of {patientQuestions.length}</p>
        </div>
        
        <div className="patient-info-content">
          <div className="question-card">
            <h2>{currentQ.question}</h2>
            <div className="input-container">
              <textarea
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handlePatientInfoSubmit();
                  }
                }}
                placeholder={currentQ.placeholder}
                className="preference-input"
                rows="2"
                autoFocus
              />
              <button
                onClick={handlePatientInfoSubmit}
                disabled={!inputMessage.trim()}
                className="preference-button"
              >
                {currentPatientQuestion < patientQuestions.length - 1 ? 'Next' : 'Start Assessment'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Preferences Screen
  if (showPreferences) {
    const currentQ = questions[currentQuestion];
    const progress = ((currentQuestion + 1) / questions.length) * 100;

    return (
      <div className="preferences-container">
        <div className="preferences-header">
          <div className="header-content">
            <div className="logo-container">
              <img src="/assets/healai-logo-optionB-onblue.svg" alt="HealAI Logo" className="logo" />
            </div>
            <div className="header-text">
              <h1>HealAI - Personalize Your Treatment</h1>
              <p>Help us create the perfect treatment plan for you</p>
            </div>
            <div className="header-spacer"></div>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${progress}%` }}></div>
          </div>
          <p className="progress-text">Question {currentQuestion + 1} of {questions.length}</p>
        </div>
        
        <div className="preferences-content">
          <div className="question-card">
            <h2>{currentQ.question}</h2>
            <div className="input-container">
              {currentQ.isMultipleChoice ? (
                <div className="multiple-choice-container">
                  {currentQ.options.map((option, index) => (
                    <button
                      key={index}
                      className={`choice-button ${inputMessage === option ? 'selected' : ''}`}
                      onClick={() => setInputMessage(option)}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              ) : (
                <textarea
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handlePreferenceSubmit();
                    }
                  }}
                  placeholder={currentQ.placeholder}
                  className="preference-input"
                  rows="3"
                  autoFocus
                />
              )}
              <button
                onClick={handlePreferenceSubmit}
                disabled={!inputMessage.trim()}
                className="preference-button"
              >
                {currentQuestion < questions.length - 1 ? 'Next' : 'Generate My Plan'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Generating Treatment Plan Screen
  if (generatingTreatment) {
    return (
      <div className="treatment-container">
        <div className="treatment-header">
          <div className="header-content">
            <div className="logo-container">
              <img src="/assets/healai-logo-optionB-onblue.svg" alt="HealAI Logo" className="logo" />
            </div>
            <div className="header-text">
              <h1>HealAI - Generating Treatment Plan</h1>
              <p>Creating your personalized recovery plan...</p>
            </div>
            <div className="header-spacer"></div>
          </div>
        </div>
        
        <div className="treatment-content">
          <div style={{ 
            display: 'flex', 
            flexDirection: 'column', 
            alignItems: 'center', 
            justifyContent: 'center', 
            height: '100%',
            textAlign: 'center',
            padding: '40px'
          }}>
            <div className="loading" style={{ 
              width: '40px', 
              height: '40px', 
              marginBottom: '20px',
              border: '4px solid #f3f3f3',
              borderTop: '4px solid #29b6f6',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite'
            }}></div>
            <h2 style={{ color: '#29b6f6', marginBottom: '10px' }}>Generating Treatment Plan</h2>
            <p style={{ color: '#666', fontSize: '16px', maxWidth: '400px' }}>
              Analyzing your symptoms, preferences, and goals to create the perfect recovery plan for you...
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Day Detail Screen - MUST be checked BEFORE treatment plan
  if (showDayDetail && selectedDay) {
  const parseDayExercises = (content) => {
    return content
      .split('\n')
      .map(line => {
        // Skip the main title line (it's handled separately in the header)
        if (line.includes(' - Week ')) {
          return '';
        }
        
        // Handle section headers (Warm-up, Main Exercises, Cool-down, etc.)
        if (line.includes('Warm-up') || line.includes('Main Exercises') || line.includes('Cool-down') || 
            line.includes('Active Recovery') || line.includes('Rest & Recovery') || 
            line.includes('What to Avoid') || line.includes('Recovery Tips')) {
          // Remove any hashtags and clean up the line
          const cleanLine = line.replace(/^#+\s*/, '').trim();
          return `<div class="day-detail-section">${cleanLine}</div>`;
        }
          
          // Handle exercise lines with YouTube links
          if (line.includes('[YouTube:')) {
            const youtubeMatch = line.match(/\[YouTube: ([^\]]+)\]/);
            // Remove dashes, stars, and clean up the exercise text
            let exerciseText = line.replace(/\[YouTube: [^\]]+\]/, '').trim();
            exerciseText = exerciseText.replace(/^-\s*/, ''); // Remove leading dash
            exerciseText = exerciseText.replace(/^\*\*/, ''); // Remove leading **
            exerciseText = exerciseText.replace(/\*\*$/, ''); // Remove trailing **
            exerciseText = exerciseText.replace(/\*\*/g, ''); // Remove any remaining **
            
            // Extract exercise name (first part before description)
            const parts = exerciseText.split(' ');
            let exerciseName, description;
            if (parts.length >= 2) {
              exerciseName = parts[0] + ' ' + parts[1]; // First two words are the exercise name
              description = parts.slice(2).join(' '); // Rest is the description
            } else {
              exerciseName = parts[0] || 'Exercise';
              description = parts.slice(1).join(' ') || 'Description';
            }
            
            if (youtubeMatch) {
              const youtubeQuery = youtubeMatch[1];
              const youtubeUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(youtubeQuery)}`;
              
              return `<div class="day-detail-exercise">
                <strong>${exerciseName}:</strong> ${description}
                <a href="${youtubeUrl}" target="_blank" rel="noopener noreferrer" style="
                  background: #ff0000;
                  color: white;
                  padding: 6px 12px;
                  border-radius: 4px;
                  text-decoration: none;
                  font-size: 12px;
                  font-weight: 600;
                  margin-left: 10px;
                  display: inline-block;
                ">▶ Watch Video</a>
              </div>`;
            }
          }
          
          
          // Handle exercise lines without YouTube links (clean up dashes and stars)
          if (line.trim() !== '' && !line.includes('[YouTube:') && !line.includes('Warm-up') && !line.includes('Main Exercises') && !line.includes('Cool-down') && !line.includes('Important Notes') && !line.includes('Active Recovery') && !line.includes('Rest & Recovery') && !line.includes('What to Avoid') && !line.includes('Recovery Tips') && !line.startsWith('Always') && !line.startsWith('Stop') && !line.startsWith('Progress') && !line.startsWith('Rest') && !line.startsWith('Consult')) {
            let cleanLine = line.trim();
            cleanLine = cleanLine.replace(/^-\s*/, ''); // Remove leading dash
            cleanLine = cleanLine.replace(/^\*\*/, ''); // Remove leading **
            cleanLine = cleanLine.replace(/\*\*$/, ''); // Remove trailing **
            cleanLine = cleanLine.replace(/\*\*/g, ''); // Remove any remaining **
            
            // Extract exercise name (first part before description)
            const parts = cleanLine.split(' ');
            if (parts.length >= 2) {
              const exerciseName = parts[0] + ' ' + parts[1]; // First two words are the exercise name
              const description = parts.slice(2).join(' '); // Rest is the description
              return `<div class="day-detail-exercise"><strong>${exerciseName}:</strong> ${description}</div>`;
            }
            return `<div class="day-detail-exercise">${cleanLine}</div>`;
          }
          
          // Handle empty lines
          if (line.trim() === '') {
            return '<br>';
          }
          
          // Skip any other lines that might have hashtags
          if (line.startsWith('#')) {
            return '';
          }
          
          return line;
        })
        .filter(line => line !== '') // Remove empty lines
        .join('');
    };

    return (
      <div className="treatment-container">
        <div className="treatment-header">
          <div className="header-content">
            <div className="logo-container">
              <img src="/assets/healai-logo-optionB-onblue.svg" alt="HealAI Logo" className="logo" />
            </div>
            <div className="header-text">
              <h1>{selectedDay.dayName} - Week {selectedDay.weekNumber}</h1>
              <p>{selectedDay.monthName} {selectedDay.dayNumber} • {userPreferences.timePerDay || '30 minutes'}</p>
            </div>
            <div className="header-spacer"></div>
          </div>
        </div>
        
        <div className="treatment-content">
          <div className="treatment-plan">
            {/* Back Button */}
            <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
              <button
                onClick={() => setShowDayDetail(false)}
                style={{
                  background: 'linear-gradient(135deg, #4fc3f7 0%, #29b6f6 100%)',
                  color: 'white',
                  border: 'none',
                  padding: '10px 20px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '500',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                ← Back to Weekly Schedule
              </button>
            </div>

            {/* Day Title - Centered and Styled */}
            <div className="day-detail-header">
              <h1 className="day-detail-title">{selectedDay.dayName} - Week {selectedDay.weekNumber}</h1>
              <div className="day-type-label">
                {selectedDay.isRestDay ? 'Recovery & Rest Guidelines' : 'Training Day'}
              </div>
            </div>

            {/* Day Exercises */}
            <div className="treatment-text">
              <div dangerouslySetInnerHTML={{ 
                __html: parseDayExercises(selectedDay.exercises)
              }} />
              
              
              {/* Completion Section */}
              <div style={{ 
                marginTop: '30px', 
                padding: '20px', 
                background: 'linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%)', 
                borderRadius: '12px',
                border: '1px solid #dee2e6'
              }}>
                <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <button
                    onClick={() => setShowDayDetail(false)}
                    style={{
                      background: 'white',
                      color: '#29b6f6',
                      border: '2px solid #29b6f6',
                      padding: '10px 22px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontSize: '16px',
                      fontWeight: '600'
                    }}
                  >
                    ← Back to Schedule
                  </button>
                  
                  {/* Completion Button - Only show for training days */}
                  {!selectedDay.isRestDay && (
                    <>
                      {isDayCompleted(getDayKey(selectedDay)) ? (
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          padding: '10px 20px',
                          background: 'linear-gradient(135deg, #4caf50 0%, #45a049 100%)',
                          color: 'white',
                          borderRadius: '8px',
                          fontSize: '16px',
                          fontWeight: '600'
                        }}>
                          <span>✅</span>
                          <span>Completed!</span>
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            const dayKey = getDayKey(selectedDay);
                            console.log('🟢 Button clicked! selectedDay:', selectedDay);
                            console.log('🟢 Generated dayKey:', dayKey);
                            markDayCompleted(dayKey);
                            // Immediately return to weekly schedule
                            setShowDayDetail(false);
                          }}
                          style={{
                            background: 'linear-gradient(135deg, #4fc3f7 0%, #29b6f6 100%)',
                            color: 'white',
                            border: 'none',
                            padding: '10px 22px',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            fontSize: '16px',
                            fontWeight: '600',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px'
                          }}
                        >
                          <span>✓</span>
                          <span>Mark as Completed</span>
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Treatment Plan Screen
  if (showTreatmentPlan) {
    return (
      <div className="treatment-container">
        <div className="treatment-header">
          <div className="header-content">
            <div className="logo-container">
              <img src="/assets/healai-logo-optionB-onblue.svg" alt="HealAI Logo" className="logo" />
            </div>
            <div className="header-text">
              <h1>{patientInfo.name}'s Treatment Plan</h1>
              <p>Diagnosis: {diagnosis || 'Treatment Plan'}</p>
            </div>
            <div className="header-spacer"></div>
          </div>
        </div>

        {/* Navigation Bar */}
        <div className="treatment-nav">
          <button 
            className={`nav-button ${treatmentView === 'treatment' ? 'active' : ''}`}
            onClick={() => setTreatmentView('treatment')}
          >
            Treatment Plan
          </button>
          <button 
            className={`nav-button ${treatmentView === 'injury' ? 'active' : ''}`}
            onClick={() => setTreatmentView('injury')}
          >
            Injury Details
          </button>
          <button 
            className={`nav-button ${treatmentView === 'additional' ? 'active' : ''}`}
            onClick={() => setTreatmentView('additional')}
          >
            Additional Exercises
          </button>
          <button 
            className={`nav-button ${treatmentView === 'tips' ? 'active' : ''}`}
            onClick={() => setTreatmentView('tips')}
          >
            Key Tips
          </button>
        </div>
        
        <div className="treatment-content">
          {/* Treatment Plan View */}
          {treatmentView === 'treatment' && (
            <div className="treatment-plan">
              {/* Weekly Schedule Navigation */}
              {weeklySchedules.length > 0 && (
              <div className="week-navigation">
                <button 
                  className="nav-arrow"
                  onClick={() => setCurrentWeek(prev => Math.max(1, prev - 1))}
                  disabled={currentWeek === 1}
                >
                  ‹
                </button>
                
                <div className="week-info">
                  <div className="week-number">Week {currentWeek}</div>
                  <div className="week-dates">
                    {weeklySchedules[currentWeek - 1] && (
                      <>
                        {weeklySchedules[currentWeek - 1].days[0].monthName} {weeklySchedules[currentWeek - 1].days[0].dayNumber} - {weeklySchedules[currentWeek - 1].days[6].monthName} {weeklySchedules[currentWeek - 1].days[6].dayNumber}
                      </>
                    )}
                  </div>
                </div>
                
                <button 
                  className="nav-arrow"
                  onClick={() => setCurrentWeek(prev => Math.min(weeklySchedules.length, prev + 1))}
                  disabled={currentWeek === weeklySchedules.length}
                >
                  ›
                </button>
              </div>
            )}






            {/* Weekly Schedule */}
            {weeklySchedules.length > 0 && (
              <div className="weekly-schedule">
                {weeklySchedules[currentWeek - 1]?.days.map((day, index) => {
                  const dayKey = getDayKey(day);
                  const isCompleted = isDayCompleted(dayKey);
                  console.log(`🔵 Day ${day.dayName}: key=${dayKey}, completed=${isCompleted}, completedDays=`, completedDays);
                  return (
                  <div 
                    key={`${dayKey}-${updateTrigger}`} 
                    className={`day-card clickable ${!day.isRestDay && isCompleted ? 'completed' : ''}`}
                    onClick={() => {
                      console.log('Day card clicked:', day, 'isRestDay:', day.isRestDay);
                      console.log('Calling handleDayClick...');
                      handleDayClick(day, currentWeek);
                    }}
                    style={{ 
                      cursor: 'pointer',
                      ...(!day.isRestDay && isDayCompleted(getDayKey(day)) && {
                        border: '2px solid #4caf50',
                        background: 'linear-gradient(135deg, #f8fff8 0%, #e8f5e8 100%)'
                      })
                    }}
                  >
                    <div className="day-header">
                      <div>
                        <div className="day-name">{day.dayName}</div>
                        <div className="day-date">{day.monthName} {day.dayNumber}</div>
                      </div>
                      <div className={`day-status ${day.isRestDay ? 'rest' : ''}`}>
                        {day.isRestDay ? 'Rest Day' : (isCompleted ? (
                          <div style={{
                            background: 'linear-gradient(135deg, #4caf50 0%, #45a049 100%) !important',
                            color: 'white !important',
                            padding: '6px 12px !important',
                            borderRadius: '6px !important',
                            fontSize: '12px !important',
                            fontWeight: '600 !important',
                            display: 'flex !important',
                            alignItems: 'center !important',
                            gap: '4px !important',
                            boxShadow: '0 2px 4px rgba(76, 175, 80, 0.3) !important'
                          }}>
                            <span>✅</span>
                            <span>Training Complete</span>
                          </div>
                        ) : 'Training Day')}
                      </div>
                    </div>
                    <div className={`day-content ${day.isRestDay ? 'rest' : ''}`}>
                      {day.isRestDay ? (
                        <p>Click to view recovery guidelines and rest day activities for optimal healing.</p>
                      ) : (
                        <div>
                          {isCompleted ? (
                            <>
                              <p><strong>Training Complete</strong> - Great job! You've finished today's training. Click to review your exercises.</p>
                              <p style={{ marginTop: '10px', color: '#4caf50', fontSize: '14px', fontWeight: '600' }}>
                                ✅ Training completed successfully!
                              </p>
                            </>
                          ) : (
                            <>
                              <p><strong>Training Day</strong> - Click anywhere on this card to see your detailed exercises for this day.</p>
                              <p style={{ marginTop: '10px', color: '#666', fontSize: '14px' }}>
                                Time commitment: {userPreferences.timePerDay || '30 minutes'}
                              </p>
                            </>
                          )}
                          {!isCompleted && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                console.log('Button clicked for day:', day);
                                handleDayClick(day, currentWeek);
                              }}
                              style={{
                                marginTop: '10px',
                                background: 'linear-gradient(135deg, #4fc3f7 0%, #29b6f6 100%)',
                                color: 'white',
                                border: 'none',
                                padding: '8px 16px',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontSize: '12px',
                                fontWeight: '500'
                              }}
                            >
                              👆 View Exercises
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  );
                })}
              </div>
            )}




              {/* Weekly Schedule Only - No General Treatment Plan Text */}
            </div>
          )}

          {/* Injury Details View */}
          {treatmentView === 'injury' && (
            <div className="treatment-plan">
              <div className="injury-details">
                <h2>Injury Details: {diagnosis || 'Shin Splints'} {affectedBodyPart ? `(${affectedBodyPart})` : ''}</h2>
                <div className="injury-content">
                  <div className="injury-section">
                    <h3>What is {diagnosis || 'Shin Splints'}?</h3>
                    <p>Shin splints, medically known as medial tibial stress syndrome, is a common condition characterized by pain along the inner edge of the shinbone (tibia){affectedBodyPart ? ` in your ${affectedBodyPart}` : ''}. This condition typically occurs when the muscles, tendons, and bone tissue around the shin become inflamed due to repetitive stress and overuse.</p>
                  </div>
                  
                  <div className="injury-section">
                    <h3>Common Causes</h3>
                    <ul>
                      <li>Sudden increase in physical activity intensity or duration</li>
                      <li>Running on hard surfaces or uneven terrain</li>
                      <li>Improper footwear or worn-out shoes</li>
                      <li>Flat feet or high arches</li>
                      <li>Weak hip and core muscles</li>
                      <li>Poor running form or biomechanics</li>
                    </ul>
                  </div>

                  <div className="injury-section">
                    <h3>Symptoms</h3>
                    <ul>
                      <li>Dull, aching pain along the inner shin</li>
                      <li>Pain that worsens during or after activity</li>
                      <li>Tenderness when touching the shin</li>
                      <li>Mild swelling in the affected area</li>
                      <li>Pain that may improve with rest</li>
                    </ul>
                  </div>

                  <div className="injury-section">
                    <h3>Recovery Timeline</h3>
                    <p>With proper treatment and rest, most cases of shin splints resolve within 3-6 weeks. However, this can vary depending on the severity of the condition and how well you follow your treatment plan.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Additional Exercises View */}
          {treatmentView === 'additional' && (
            <div className="treatment-plan">
              <div className="additional-exercises">
                <h2>Additional Exercises & Treatment {affectedBodyPart ? `(${affectedBodyPart})` : ''}</h2>
                <div className="exercise-categories">
                  <div className="exercise-category">
                    <h3>Strengthening Exercises</h3>
                    <ul>
                      <li><strong>Tibialis Anterior Strengthening:</strong> Sit with legs extended, point toes up and down slowly{affectedBodyPart ? ` (focus on ${affectedBodyPart})` : ''}</li>
                      <li><strong>Hip Abductor Strengthening:</strong> Side-lying leg lifts to strengthen hip muscles{affectedBodyPart ? ` (${affectedBodyPart} side)` : ''}</li>
                      <li><strong>Core Strengthening:</strong> Planks and dead bugs to improve stability</li>
                      <li><strong>Glute Strengthening:</strong> Clamshells and bridges to support lower body{affectedBodyPart ? ` (especially ${affectedBodyPart} side)` : ''}</li>
                    </ul>
                  </div>

                  <div className="exercise-category">
                    <h3>Flexibility & Mobility</h3>
                    <ul>
                      <li><strong>Foam Rolling:</strong> Roll the calves, shins, and IT band daily{affectedBodyPart ? ` (focus on ${affectedBodyPart})` : ''}</li>
                      <li><strong>Dynamic Stretching:</strong> Leg swings and walking lunges before activity{affectedBodyPart ? ` (${affectedBodyPart} leg)` : ''}</li>
                      <li><strong>Static Stretching:</strong> Hold stretches for 30-60 seconds after activity{affectedBodyPart ? ` (${affectedBodyPart} side)` : ''}</li>
                      <li><strong>Ankle Mobility:</strong> Alphabet exercises with your toes{affectedBodyPart ? ` (${affectedBodyPart} foot)` : ''}</li>
                    </ul>
                  </div>

                  <div className="exercise-category">
                    <h3>Alternative Activities</h3>
                    <ul>
                      <li><strong>Swimming:</strong> Low-impact cardio that doesn't stress the shins</li>
                      <li><strong>Cycling:</strong> Great for maintaining fitness while recovering</li>
                      <li><strong>Elliptical:</strong> Low-impact alternative to running</li>
                      <li><strong>Yoga:</strong> Improves flexibility and strength</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Key Tips View */}
          {treatmentView === 'tips' && (
            <div className="treatment-plan">
              <div className="key-tips">
                <h2>Key Tips to Accelerate Recovery</h2>
                <div className="tips-grid">
                  <div className="tip-card">
                    <h3>🏃‍♂️ Activity Modification</h3>
                    <ul>
                      <li>Reduce running intensity by 50% initially</li>
                      <li>Switch to softer surfaces (grass, track) when possible</li>
                      <li>Take rest days between intense workouts</li>
                      <li>Listen to your body - pain is a warning sign</li>
                    </ul>
                  </div>

                  <div className="tip-card">
                    <h3>👟 Footwear & Equipment</h3>
                    <ul>
                      <li>Replace running shoes every 300-500 miles</li>
                      <li>Consider orthotics if you have flat feet</li>
                      <li>Use compression sleeves during activity</li>
                      <li>Invest in proper running socks</li>
                    </ul>
                  </div>

                  <div className="tip-card">
                    <h3>❄️ Recovery Techniques</h3>
                    <ul>
                      <li>Ice the affected area for 15-20 minutes after activity</li>
                      <li>Use ice massage for deeper penetration</li>
                      <li>Elevate legs when resting</li>
                      <li>Consider contrast therapy (hot/cold)</li>
                    </ul>
                  </div>

                  <div className="tip-card">
                    <h3>🍎 Nutrition & Hydration</h3>
                    <ul>
                      <li>Stay well-hydrated to support tissue repair</li>
                      <li>Eat anti-inflammatory foods (berries, leafy greens)</li>
                      <li>Ensure adequate protein for muscle repair</li>
                      <li>Consider omega-3 supplements</li>
                    </ul>
                  </div>

                  <div className="tip-card">
                    <h3>💤 Sleep & Recovery</h3>
                    <ul>
                      <li>Aim for 7-9 hours of quality sleep</li>
                      <li>Sleep with a pillow between legs for alignment</li>
                      <li>Consider magnesium supplements for muscle relaxation</li>
                      <li>Manage stress levels through meditation or breathing</li>
                    </ul>
                  </div>

                  <div className="tip-card">
                    <h3>📈 Gradual Progression</h3>
                    <ul>
                      <li>Follow the 10% rule - increase activity by 10% weekly</li>
                      <li>Keep a training log to track progress</li>
                      <li>Don't rush back to full intensity</li>
                      <li>Celebrate small victories along the way</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }


  return (
    <div className="chat-container">
      <div className="chat-header">
        <div className="header-content">
          <div className="logo-container">
            <img src="/assets/healai-logo-optionB-onblue.svg" alt="HealAI Logo" className="logo" />
          </div>
          <div className="header-text">
            <h1>HealAI - Virtual Physio Assistant</h1>
            <p>Get symptom assessment and recovery recommendations through conversation.</p>
          </div>
          <div className="header-spacer"></div>
        </div>
      </div>

      <div className="chat-messages">
        {messages.length === 0 && (
          <div className="welcome-message">
            <h3>Welcome! I'm HealAI, your virtual physiotherapy assistant.</h3>
            <p>I'll ask you questions about your symptoms to provide assessment and treatment recommendations.</p>
            <div style={{ background: '#f0f8ff', padding: '15px', borderRadius: '8px', margin: '15px 0', textAlign: 'left', maxWidth: '500px', margin: '15px auto' }}>
              <h4 style={{ margin: '0 0 10px 0', color: '#29b6f6' }}>⚡ Quick Assessment:</h4>
              <ul style={{ margin: '0', paddingLeft: '20px', fontSize: '14px', lineHeight: '1.6' }}>
                <li><strong>Strategic Questions</strong> - Only the most diagnostic questions</li>
                <li><strong>Rapid Diagnosis</strong> - Typically 3-6 questions</li>
                <li><strong>High-Yield Focus</strong> - Skip routine, ask what matters</li>
                <li><strong>Fast Treatment Plan</strong> - Immediate recommendations</li>
              </ul>
              <p style={{ margin: '10px 0 0 0', fontSize: '13px', fontStyle: 'italic' }}>
                I'll ask the most important questions first to reach your diagnosis quickly and efficiently.
              </p>
            </div>
            <p><strong>What's your main concern or symptom today?</strong></p>
          </div>
        )}

        {messages.map((message) => (
          <div key={message.id} className={`message ${message.type} ${message.isError ? 'error' : ''}`}>
            <div className="message-avatar">
              {message.type === 'user' ? <User size={20} /> : <Bot size={20} />}
            </div>
            <div className="message-content">
              <div className="message-text">{message.content}</div>
              <div className="message-time">{message.timestamp}</div>
            </div>
          </div>
        ))}

        {loading && (
          <div className="message bot">
            <div className="message-avatar">
              <Bot size={20} />
            </div>
            <div className="message-content">
              <div className="message-text">
                <Loader className="loading" />
                HealAI is analyzing your symptoms...
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className="chat-input-container">
        <div className="chat-input-wrapper">
          <textarea
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Describe your symptoms, pain, or injury..."
            className="chat-input"
            rows="1"
            disabled={loading}
          />
          <button
            onClick={handleSendMessage}
            disabled={loading || !inputMessage.trim()}
            className="send-button"
          >
            <Send size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default App;
