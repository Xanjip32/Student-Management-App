//import module 
const express = require('express');
const path = require('path'); 

//create app instance 
const app = express();  
const port = 3000;  

//middleware: logger
const logger = (req, res, next) => {
  const time = new Date().toLocaleString('en-US');
  console.log(`[${time}] ${req.method} ${req.url}`);
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`-> ${res.statusCode} (${duration}ms)`);
  });
  next();
};
app.use(logger);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));


// Student data
let students = [
  { id: 1, name: 'Hong Gildong', email: 'hong@univ.ac.kr', grade: 3, major: 'Computer Science' },
  { id: 2, name: 'Kim Cheolsu', email: 'kim@univ.ac.kr', grade: 2, major: 'Information Technology' },
  { id: 3, name: 'Lee Younghee', email: 'lee@univ.ac.kr', grade: 4, major: 'Software Engineering' }
];
let nextId = 4;

app.use(express.static(path.join(__dirname, 'public'))); 

// // Root endpoint
// app.get('/', (req, res) => {
//   res.json({
//     message: 'Welcome to the Student App!',
//     version: '1.0.0',
//     endpoints: {
//       'GET /api/students': 'Get all students',
//       'POST /api/students': 'Add a new student',
//     }
//   });
// });

// Get all students (with optional filters)
// Get all students (with optional filters and sorting)
app.get('/api/students', (req, res) => {
  const { grade, major, sort, order } = req.query;
  let result = [...students];

  // --- 1. Filtering Logic ---
  if (grade) {
    result = result.filter(student => student.grade === parseInt(grade));
  }
  if (major) {
    result = result.filter(student => student.major === major);
  }

  // --- 2. Sorting Logic ---
 // --- 2. Sorting Logic ---
  if (sort) {
    result.sort((a, b) => {
      let valA = a[sort];
      let valB = b[sort];

      // Handle String comparison (names, majors)
      if (typeof valA === 'string' && typeof valB === 'string') {
        valA = valA.toLowerCase();
        valB = valB.toLowerCase();
        
        if (valA < valB) return order === 'desc' ? 1 : -1;
        if (valA > valB) return order === 'desc' ? -1 : 1;
        return 0;
      }

      // Handle Number comparison (grade, id)
      return order === 'desc' ? valB - valA : valA - valB;
    });
  }

  res.json(result);
});

// Search students by partial name
app.get('/api/students/search', (req, res) => {
  const { name } = req.query;
  if (!name) return res.json([]);

  const regex = new RegExp(name, 'i'); // case-insensitive
  const results = students.filter(s => regex.test(s.name));
  res.json(results);
});

// Statistics endpoint
app.get('/api/stats', (req, res) => {
  console.log("✅ Stats endpoint hit");
  const total = students.length;

  const gradeCounts = {};
  students.forEach(s => {
    gradeCounts[s.grade] = (gradeCounts[s.grade] || 0) + 1;
  });

  const majorCounts = {};
  students.forEach(s => {
    majorCounts[s.major] = (majorCounts[s.major] || 0) + 1;
  });

  res.json({
    totalStudents: total,
    countByGrade: gradeCounts,
    countByMajor: majorCounts
  });
});


// Get student by ID
app.get('/api/students/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const student = students.find(s => s.id === id);
  if (!student) {
    return res.status(404).json({ error: 'Student not found' });
  }
  res.json(student);
});

// Add new student
// Add new student (with duplicate email check)
app.post('/api/students', (req, res) => {
  const { name, email, grade, major } = req.body;

  // 1. Validate that all fields are provided
  if (!name || !email || !grade || !major) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  // 2. Check if email already exists (Case-insensitive check)
  const emailExists = students.some(
    student => student.email.toLowerCase() === email.toLowerCase()
  );

  if (emailExists) {
    // Return 409 Conflict
    return res.status(409).json({ error: 'A student with this email already exists' });
  }

  // 3. If everything is fine, create and add the student
  const newStudent = {
    id: nextId++,
    name,
    email,
    grade,
    major
  };
  students.push(newStudent);
  res.status(201).json(newStudent);
});

// Update student
app.put('/api/students/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const { name, email, grade, major } = req.body;
  const idx = students.findIndex(s => s.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Student not found' });
  }
  students[idx] = {
    ...students[idx],
    ...(name && { name }),
    ...(email && { email }),
    ...(grade && { grade }),
    ...(major && { major })
  };
  res.json(students[idx]);
});

// Delete student
app.delete('/api/students/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const idx = students.findIndex(s => s.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Student not found' });
  }
  const deletedStudent = students.splice(idx, 1)[0];
  res.json({ message: 'Student deleted successfully', data: deletedStudent });
});


// Start server
app.listen(port, () => {
  console.log(`Server is running on at http://localhost:${port}`);
});
