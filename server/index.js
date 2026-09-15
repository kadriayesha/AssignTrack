import cors from 'cors';
import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import { PDFParse } from 'pdf-parse';
import mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, 'data');
const uploadDir = path.join(__dirname, 'uploads');
const dbFile = path.join(dataDir, 'assigntrack.json');
const PORT = Number(globalThis.process.env.PORT || 5000);
const JWT_SECRET = globalThis.process.env.JWT_SECRET || 'assigntrack-development-secret';
const COLLEGE_EMAIL_PATTERN = /^[^\s@]+@aiktc\.ac\.in$/i;
const STUDENT_EMAIL_PATTERN = /^([0-9]{2})(d?bit)([0-9]+)@aiktc\.ac\.in$/i;

fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(uploadDir, { recursive: true });

const id = (prefix) => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
const now = () => new Date().toISOString();

function createSeed() {
  const users = [
    { id: 'u_admin', name: 'System Administrator', username: 'admin', email: 'admin@aiktc.ac.in', passwordHash: bcrypt.hashSync('Admin@123', 10), role: 'admin', isActive: true, isAuthorized: true, createdAt: now(), updatedAt: now() },
    { id: 'u_faculty', name: 'Prof. Rahul Sharma', username: 'rahul.sharma', email: 'rahul.sharma@aiktc.ac.in', passwordHash: bcrypt.hashSync('Faculty@123', 10), role: 'faculty', facultyId: 'FAC-001', department: 'Information Technology', isActive: true, isAuthorized: true, createdAt: now(), updatedAt: now() },
    { id: 'u_student', name: 'Shahbaz Anjum', username: '24bit14', email: '24bit14@aiktc.ac.in', passwordHash: bcrypt.hashSync('Student@123', 10), role: 'student', studentId: 'STU-001', enrollmentYear: 2024, course: 'BSc Information Technology', department: 'BSc IT', rollNumber: '14', semester: 'VI', isActive: true, isAuthorized: true, createdAt: now(), updatedAt: now() },
    { id: 'u_student2', name: 'Mira Desai', username: '25bit32', email: '25bit32@aiktc.ac.in', passwordHash: bcrypt.hashSync('Student@123', 10), role: 'student', studentId: 'STU-002', enrollmentYear: 2025, course: 'BSc Information Technology', department: 'BSc IT', rollNumber: '32', semester: 'VI', isActive: true, isAuthorized: true, createdAt: now(), updatedAt: now() },
  ];
  const subjects = [
    { id: 'sub_web', name: 'Web Development', code: 'WDEV601', facultyId: 'u_faculty', studentIds: ['u_student', 'u_student2'], active: true, createdAt: now() },
    { id: 'sub_db', name: 'Database Management', code: 'DBMS602', facultyId: 'u_faculty', studentIds: ['u_student', 'u_student2'], active: true, createdAt: now() },
  ];
  const assignments = [
    { id: 'a_web', title: 'Responsive Portfolio Website', description: 'Build a responsive portfolio website that presents your projects and skills clearly.', instructions: 'Use semantic HTML, responsive CSS, and submit the source files in a ZIP archive.', subjectId: 'sub_web', facultyId: 'u_faculty', studentIds: ['u_student', 'u_student2'], deadline: '2026-09-18T23:59:00.000Z', maximumMarks: 20, allowedFileTypes: ['pdf', 'zip'], maxFileSize: 10, attemptsAllowed: 2, resources: [], active: true, createdAt: now(), updatedAt: now() },
    { id: 'a_db', title: 'Database Normalization Report', description: 'Prepare a report covering normalization, ER diagrams, and relational database concepts.', instructions: 'Include diagrams and examples up to third normal form.', subjectId: 'sub_db', facultyId: 'u_faculty', studentIds: ['u_student', 'u_student2'], deadline: '2026-09-25T23:59:00.000Z', maximumMarks: 25, allowedFileTypes: ['pdf', 'docx'], maxFileSize: 8, attemptsAllowed: 1, resources: [], active: true, createdAt: now(), updatedAt: now() },
  ];
  const submissions = [];
  const notifications = [
    { id: 'n_student', recipientId: 'u_student', title: 'New assignment posted', message: 'Responsive Portfolio Website is ready for submission.', type: 'assignment', read: false, createdAt: now(), link: '/student/assignments' },
    { id: 'n_faculty', recipientId: 'u_faculty', title: 'Welcome to AssignTrack', message: 'Your faculty workspace is ready.', type: 'system', read: false, createdAt: now(), link: '/faculty/dashboard' },
  ];
  return { users, subjects, assignments, submissions, notifications, announcements: [], doubts: [], activities: [] };
}

function loadDb() {
  if (!fs.existsSync(dbFile)) {
    const seed = createSeed();
    fs.writeFileSync(dbFile, JSON.stringify(seed, null, 2));
    return seed;
  }
  const stored = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
  let changed = false;
  if (!Array.isArray(stored.announcements)) { stored.announcements = []; changed = true; }
  if (!Array.isArray(stored.doubts)) { stored.doubts = []; changed = true; }
  const legacyIdentityMap = { 'admin@assigntrack.local': 'admin@aiktc.ac.in', 'faculty@assigntrack.local': 'rahul.sharma@aiktc.ac.in', 'student@assigntrack.local': '24bit14@aiktc.ac.in', 'mira@assigntrack.local': '25bit32@aiktc.ac.in' };
  stored.users = (stored.users || []).map((user) => {
    const next = { ...user };
    if (legacyIdentityMap[next.email?.toLowerCase()]) { next.email = legacyIdentityMap[next.email.toLowerCase()]; next.username = next.email.split('@')[0]; changed = true; }
    if (next.active !== undefined && next.isActive === undefined) { next.isActive = next.active; changed = true; }
    if (next.isAuthorized === undefined) { next.isAuthorized = next.role === 'faculty' || next.role === 'admin'; changed = true; }
    if (next.role === 'student') {
      const student = STUDENT_EMAIL_PATTERN.exec(next.email || '');
      if (student) { const rollNumber = `${student[1]}${student[2].toLowerCase()}${student[3]}`; if (!next.enrollmentYear) next.enrollmentYear = 2000 + Number(student[1]); if (!next.department) next.department = 'BSc IT'; if (next.rollNumber !== rollNumber) next.rollNumber = rollNumber; changed = true; }
    }
    if (next.role === 'student' && !next.academicYear) { next.academicYear = ['I', 'II'].includes(String(next.semester).toUpperCase()) ? 'FY' : ['III', 'IV'].includes(String(next.semester).toUpperCase()) ? 'SY' : 'TY'; changed = true; }
    if (!next.updatedAt) { next.updatedAt = next.createdAt || now(); changed = true; }
    return next;
  });
  stored.subjects = (stored.subjects || []).map((subject) => { if (!subject.academicYear) { subject.academicYear = 'TY'; changed = true; } return subject; });
  if (changed) fs.writeFileSync(dbFile, JSON.stringify(stored, null, 2));
  return stored;
}

let db = loadDb();
const save = () => fs.writeFileSync(dbFile, JSON.stringify(db, null, 2));
const ensureSubmissionFile = (submission) => {
  const assignment = db.assignments.find((item) => item.id === submission.assignmentId);
  const questions = assignment?.questions || [];
  const isMcq = Boolean(submission.answers && questions.length && questions.every((question) => question.type === 'MCQ' || question.type === 'Multiple Choice' || question.options?.length === 4));
  if (submission.file && !isMcq && !submission.file.path?.endsWith('.json')) return submission;
  const student = findUser(submission.studentId);
  const faculty = findUser(assignment?.facultyId);
  const subject = subjectFor(assignment?.subjectId);
  const filename = isMcq ? `${submission.id}-mcq.txt` : `${submission.id}.txt`;
  const filePath = path.join(uploadDir, filename);
  const report = isMcq ? [`Assignment: ${assignment?.title || 'Quiz'}`, `Subject: ${subject?.name || '-'}`, `Faculty: ${faculty?.name || '-'}`, `Student: ${student?.name || 'Student'}`, `Student email: ${student?.email || '-'}`, `Submitted: ${submission.submittedAt || '-'}`, `Attempt: ${submission.attemptNumber || '-'}`, `Status: ${submission.status || '-'}`, `Marks: ${submission.marks ?? '-'} / ${submission.maximumMarks ?? assignment?.maximumMarks ?? '-'}`, `Comment: ${submission.comment || '-'}`, '', 'Questions and Answers:', ...questions.map((question, index) => { const selected = String(submission.answers?.[question.id] || '-').toUpperCase(); const selectedText = selected.length === 1 ? question.options?.[selected.charCodeAt(0) - 65] || '-' : '-'; const correct = String(question.correctAnswer || '-').toUpperCase(); const correctText = correct.length === 1 ? question.options?.[correct.charCodeAt(0) - 65] || '-' : '-'; return [`${index + 1}. ${question.questionText}`, ...(question.options || []).map((option, optionIndex) => `   ${String.fromCharCode(65 + optionIndex)}. ${option}`), `Student answer: ${selected}. ${selectedText}`, `Correct answer: ${correct}. ${correctText}`, ''].join('\n'); }), `Feedback: ${submission.feedback || '-'}`].join('\n') : [`Assignment: ${assignment?.title || 'Quiz'}`, `Student: ${student?.name || 'Student'}`, `Submitted: ${submission.submittedAt}`, `Marks: ${submission.marks ?? '-'} / ${submission.maximumMarks ?? '-'}`, '', 'Answers:', ...Object.entries(submission.answers || {}).map(([questionId, answer]) => `${questionId}: ${answer}`)].join('\n');
  fs.writeFileSync(filePath, report);
  submission.file = { name: `${assignment?.title || 'quiz'}-submission.txt`, path: filename, size: fs.statSync(filePath).size, type: 'text/plain' };
  save();
  return submission;
};

function ensureDemoData() {
  const faculty = db.users.find((user) => user.id === 'u_faculty');
  const student = db.users.find((user) => user.id === 'u_student');
  if (!faculty || !student) return;
  const admin = db.users.find((user) => user.id === 'u_admin');
  if (admin) admin.name = 'Admin User';
  faculty.name = 'Prof. Rahul Sharma';
  const databaseAssignment = db.assignments.find((assignment) => assignment.id === 'a_db');
  if (databaseAssignment) {
    databaseAssignment.title = 'MongoDB Database Design';
    databaseAssignment.description = 'Design a MongoDB data model and document the collections, relationships, and indexing decisions.';
  }
  const subjects = [
    ['sub_cloud', 'Cloud Computing', 'CLOUD603'],
    ['sub_se', 'Software Engineering', 'SE604'],
  ];
  subjects.forEach(([idValue, name, code]) => {
    if (!db.subjects.some((subject) => subject.id === idValue)) {
      db.subjects.push({ id: idValue, name, code, facultyId: faculty.id, studentIds: [student.id, 'u_student2'], active: true, createdAt: now() });
    }
  });
  db.subjects = db.subjects.filter((subject) => !subject.id.endsWith('_se607'));
  db.users.filter((user) => user.role === 'faculty' && !db.subjects.some((subject) => subject.facultyId === user.id)).forEach((unassignedFaculty) => {
    [['Operating Systems', 'OS605'], ['Computer Networks', 'CN606'], ['Information Security', 'IS607']].forEach(([name, code]) => {
      if (!db.subjects.some((subject) => subject.name === name)) {
        db.subjects.push({ id: `sub_${unassignedFaculty.id}_${code.toLowerCase()}`, name, code, facultyId: unassignedFaculty.id, studentIds: [student.id, 'u_student2'], active: true, createdAt: now() });
      }
    });
  });
  const demoAssignments = [
    ['a_cloud', 'Cloud Architecture Report', 'sub_cloud', '2026-09-24T23:59:00.000Z', 20],
    ['a_se', 'Software Testing Assignment', 'sub_se', '2026-09-27T23:59:00.000Z', 20],
  ];
  demoAssignments.forEach(([idValue, title, subjectId, deadline, maximumMarks]) => {
    if (!db.assignments.some((assignment) => assignment.id === idValue)) {
      db.assignments.push({ id: idValue, title, description: `Complete the ${title.toLowerCase()} and submit your work for review.`, instructions: 'Submit a readable PDF or ZIP file before the deadline.', subjectId, facultyId: faculty.id, studentIds: [student.id, 'u_student2'], deadline, maximumMarks, allowedFileTypes: ['pdf', 'zip'], maxFileSize: 10, attemptsAllowed: 2, resources: [], active: true, createdAt: now(), updatedAt: now() });
    }
  });
  const seedSubmission = (submissionId, assignmentId, status, marks, feedback, filename) => {
    if (!db.submissions.some((submission) => submission.id === submissionId)) {
      const filePath = path.join(uploadDir, filename);
      if (!fs.existsSync(filePath)) fs.writeFileSync(filePath, `AssignTrack demo file for ${assignmentId}`);
      db.submissions.push({ id: submissionId, assignmentId, studentId: student.id, file: { name: filename, path: filename, size: fs.statSync(filePath).size, type: 'application/pdf' }, comment: 'Development demo submission', submittedAt: now(), attemptNumber: 1, status, maximumMarks: db.assignments.find((item) => item.id === assignmentId).maximumMarks, ...(status === 'graded' ? { marks, feedback, evaluatedBy: faculty.id, evaluatedAt: now() } : {}) });
    }
  };
  seedSubmission('demo_submission_db', 'a_db', 'submitted', null, '', 'demo-database-design.pdf');
  seedSubmission('demo_submission_cloud', 'a_cloud', 'graded', 17, 'Strong architecture choices. Add more detail to the cost analysis.', 'demo-cloud-report.pdf');
  const notification = (idValue, title, message, type, link) => {
    if (!db.notifications.some((item) => item.id === idValue)) db.notifications.push({ id: idValue, recipientId: student.id, title, message, type, read: false, createdAt: now(), link });
  };
  notification('demo_notification_cloud', 'Assignment graded', 'Cloud Architecture Report has been graded: 17/20.', 'grade', '/student/grades');
  notification('demo_notification_db', 'Submission received', 'Your MongoDB Database Design submission is being reviewed.', 'submission', '/student/submissions');
  save();
}

ensureDemoData();
const publicUser = (user) => {
  const safeUser = { ...user };
  delete safeUser.passwordHash;
  return safeUser;
};
const findUser = (userId) => db.users.find((user) => user.id === userId);
const isFacultyId = (userId) => !userId || findUser(userId)?.role === 'faculty';
db.submissions.filter((submission) => !submission.file && submission.answers).forEach(ensureSubmissionFile);
const subjectFor = (subjectId) => db.subjects.find((subject) => subject.id === subjectId);
const assignmentStatus = (assignment, submission) => {
  if (!submission) return { status: 'not_started', isLate: false };
  if (submission.status === 'resubmission_required') return { status: 'returned', isLate: false };
  if (submission.status === 'graded') return { status: 'evaluated', isLate: new Date(submission.submittedAt) > new Date(assignment.deadline) };
  return { status: 'under_review', isLate: new Date(submission.submittedAt) > new Date(assignment.deadline) };
};
const assignmentView = (assignment, studentId) => ({
  ...assignment,
  subject: subjectFor(assignment.subjectId),
  faculty: publicUser(findUser(assignment.facultyId) || {}),
  questions: (assignment.questions || []).map((question) => {
    const safeQuestion = { ...question };
    if (safeQuestion.type === 'Multiple Choice') safeQuestion.type = 'MCQ';
    if (Array.isArray(safeQuestion.options) && safeQuestion.options.length === 4) safeQuestion.type = 'MCQ';
    if (studentId && safeQuestion.marks) safeQuestion.questionText = `${safeQuestion.questionText} (Marks: ${safeQuestion.marks})`;
    delete safeQuestion.category;
    delete safeQuestion.tags;
    if (studentId) delete safeQuestion.correctAnswer;
    return safeQuestion;
  }),
  submission: db.submissions.filter((item) => item.assignmentId === assignment.id && (!studentId || item.studentId === studentId)).sort((a, b) => b.attemptNumber - a.attemptNumber)[0] || null,
  ...(studentId ? assignmentStatus(assignment, db.submissions.filter((item) => item.assignmentId === assignment.id && item.studentId === studentId).sort((a, b) => b.attemptNumber - a.attemptNumber)[0]) : {}),
});
const fail = (res, status, message) => res.status(status).json({ message });
const isCollegeEmail = (email) => COLLEGE_EMAIL_PATTERN.test(String(email || '').trim());
const studentDetails = (email) => {
  const match = STUDENT_EMAIL_PATTERN.exec(String(email || '').trim().toLowerCase());
  return match ? { enrollmentYear: 2000 + Number(match[1]), department: 'BSc IT', rollNumber: `${match[1]}${match[2].toLowerCase()}${match[3]}` } : null;
};
const questionTypes = new Set(['MCQ', 'Short Answer', 'Long Answer']);
const importedQuestionType = (value) => {
  const type = String(value || '').trim().toLowerCase();
  if (/multiple|mcq|choice/.test(type)) return 'MCQ';
  if (/long/.test(type)) return 'Long Answer';
  if (/short/.test(type)) return 'Short Answer';
  return null;
};
const normalizeQuestion = (question, index = 0) => {
  const type = importedQuestionType(question.type) || question.type;
  const options = Array.isArray(question.options) ? question.options.map((option) => String(option || '').trim()) : ['', '', '', ''];
  const normalized = { id: question.id || id(`question_${index}`), questionText: String(question.questionText || '').trim(), type: questionTypes.has(type) ? type : 'Short Answer', marks: Number(question.marks || 1), options: type === 'MCQ' ? options.slice(0, 4) : [], correctAnswer: type === 'MCQ' ? String(question.correctAnswer || '').trim() : '', source: question.source === 'question-bank' ? 'question-bank' : 'manual' };
  return normalized;
};
const validateQuestions = (questions, maximumMarks) => {
  if (!Array.isArray(questions) || !questions.length) return 'At least one question is required.';
  const normalized = questions.map(normalizeQuestion);
  for (const question of normalized) {
    if (!question.questionText) return 'Question text cannot be empty.';
    if (!Number.isFinite(question.marks) || question.marks <= 0 || question.marks * 2 !== Math.round(question.marks * 2)) return 'Question marks must be positive values in 0.5 increments.';
    if (question.type === 'MCQ' && (question.options.length !== 4 || question.options.some((option) => !option) || !['A', 'B', 'C', 'D'].includes(question.correctAnswer))) return 'MCQ questions require four options and a correct answer.';
  }
  if (normalized.reduce((sum, question) => sum + question.marks, 0) > Number(maximumMarks)) return 'Total question marks cannot exceed maximum marks.';
  return null;
};
const parseQuestionBank = (text) => {
  const lines = text.split(/\r?\n/).map((line) => line.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const questions = [];
  let current = null;
  const parseType = importedQuestionType;
  const push = () => { if (current?.questionText) questions.push(current); current = null; };
  lines.forEach((line) => {
    const match = line.match(/^(?:Q(?:uestion)?\s*)?(\d+)[-.):]\s*(.+)$/i);
    if (match) {
      push();
      const markMatch = match[2].match(/\s*[[(]\s*(\d+)\s*marks?\s*[\])]\s*$/i);
      const questionText = (markMatch ? match[2].slice(0, markMatch.index) : match[2]).trim();
      const typeMatch = questionText.match(/\s*[[(]\s*(multiple choice|mcq|short answer|long answer)\s*[\])]\s*$/i);
      current = { questionText: (typeMatch ? questionText.slice(0, typeMatch.index) : questionText).trim(), type: typeMatch ? parseType(typeMatch[1]) : 'Short Answer', marks: markMatch ? Number(markMatch[1]) : 1, options: [], correctAnswer: '', source: 'question-bank' };
      return;
    }
    const typeLine = line.match(/^(?:question\s*)?type\s*[:-]\s*(multiple choice|mcq|short answer|long answer)\s*$/i);
    if (typeLine && current) { current.type = parseType(typeLine[1]); return; }
    const option = line.match(/^([A-D])[.)]\s*(.+)$/i);
    if (option && current) {
      current.type = 'MCQ';
      current.options = [...(current.options || []), option[2].trim()];
      return;
    }
    const answer = line.match(/^(?:answer|correct answer)\s*[:-]?\s*([A-D])\b/i);
    if (answer && current) { current.correctAnswer = answer[1].toUpperCase(); return; }
    if (current && !current.options?.length && !/^answer/i.test(line)) current.questionText += ` ${line}`;
  });
  push();
  return questions.map((question, index) => normalizeQuestion({ ...question, id: id(`imported_${index}`) }, index));
};
const parseExcelQuestionBank = (buffer) => {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  if (!sheet) return [];
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
  return rows.map((row, index) => {
    const values = Object.fromEntries(Object.entries(row).map(([key, value]) => [key.toLowerCase().replace(/[^a-z0-9]/g, ''), value]));
    const options = ['a', 'b', 'c', 'd'].map((letter) => String(values[`option${letter}`] || values[letter] || '').trim());
    const rawType = values.type || values.questiontype || values.answertype || values.responsetype || values.format || values.kind || '';
    const type = options.some(Boolean) ? 'MCQ' : importedQuestionType(rawType) || 'Short Answer';
    let correctAnswer = String(values.correctanswer || values.answer || '').trim().toUpperCase().replace(/^OPTION\s+/, '');
    if (!['A', 'B', 'C', 'D'].includes(correctAnswer)) correctAnswer = '';
    return normalizeQuestion({ id: id(`imported_${index}`), questionText: values.questiontext || values.question || values.text || String(Object.values(row)[0] || ''), type, options, correctAnswer, marks: Number(values.marks || values.mark || 1), source: 'question-bank' }, index);
  }).filter((question) => question.questionText);
};
const accountIsUsable = (user) => Boolean(user && user.isActive !== false && user.active !== false && (user.role !== 'faculty' || user.isAuthorized === true));

function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return fail(res, 401, 'Authentication required.');
  try {
    const claims = jwt.verify(token, JWT_SECRET);
    const user = findUser(claims.id);
    if (!accountIsUsable(user)) return fail(res, 401, 'Your account is currently inactive. Please contact the administrator.');
    req.user = { id: user.id, role: user.role };
    next();
  } catch {
    return fail(res, 401, 'Your session has expired.');
  }
}

const allow = (...roles) => (req, res, next) => roles.includes(req.user.role) ? next() : fail(res, 403, 'You are not authorized to access this page.');

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (_req, file, callback) => callback(null, `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`),
});
const upload = multer({ storage, limits: { fileSize: 20 * 1024 * 1024 }, fileFilter: (_req, file, callback) => {
  const allowed = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'zip', 'xlsx', 'xls'];
  const extension = path.extname(file.originalname).slice(1).toLowerCase();
  callback(null, allowed.includes(extension));
} });

const app = express();
app.use(cors());
app.use(express.json());
app.get('/', (_req, res) => res.json({ name: 'AssignTrack API', status: 'ok', frontend: 'http://localhost:5173', health: '/api/health' }));
app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'assigntrack-api', timestamp: now() }));

app.post('/api/auth/login', async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!isCollegeEmail(email)) return fail(res, 400, 'Please use your AIKTC college email address.');
  const user = db.users.find((item) => item.email.toLowerCase() === email);
  if (!user) return fail(res, 404, 'Account not found. Please register or contact the administrator.');
  if (user.role === 'faculty' && user.isAuthorized !== true) return fail(res, 403, 'This faculty account has not been authorized.');
  if (user.isActive === false || user.active === false) return fail(res, 403, 'Your account is currently inactive. Please contact the administrator.');
  if (!(await bcrypt.compare(String(req.body.password || ''), user.passwordHash))) return fail(res, 401, 'Invalid email or password.');
  const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '8h' });
  res.json({ token, user: publicUser(user) });
});

app.post('/api/auth/register', async (req, res) => {
  const { name, email, academicYear, password } = req.body;
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!name || !normalizedEmail || !password) return fail(res, 400, 'Full name, college email, and password are required.');
  if (!isCollegeEmail(normalizedEmail)) return fail(res, 400, 'Please use your AIKTC college email address.');
  const student = studentDetails(normalizedEmail);
  if (!student) return fail(res, 400, 'Please enter a valid AIKTC BSc IT student email.');
  const validSemesters = { FY: ['I', 'II'], SY: ['III', 'IV'], TY: ['V', 'VI'] };
  if (!validSemesters[academicYear]?.includes(String(req.body.semester || '').toUpperCase())) return fail(res, 400, 'Please select a valid semester for your year.');
  if (db.users.some((user) => user.email.toLowerCase() === normalizedEmail)) return fail(res, 409, 'This college email is already registered.');
  const semester = String(req.body.semester).toUpperCase();
  const user = { id: id('u'), name: name.trim(), username: normalizedEmail.split('@')[0], email: normalizedEmail, passwordHash: await bcrypt.hash(password, 10), role: 'student', studentId: `STU-${String(db.users.length).padStart(3, '0')}`, course: 'BSc Information Technology', ...student, academicYear, semester, isActive: true, isAuthorized: true, createdAt: now(), updatedAt: now() };
  db.users.push(user); save(); res.status(201).json({ user: publicUser(user) });
});
app.get('/api/auth/me', auth, (req, res) => res.json({ user: publicUser(findUser(req.user.id)) }));
app.post('/api/auth/logout', (_req, res) => res.json({ message: 'Logged out.' }));

const googleStates = new Map();
app.get('/api/auth/google', (req, res) => {
  const clientId = globalThis.process.env.GOOGLE_CLIENT_ID;
  const redirectUri = globalThis.process.env.GOOGLE_REDIRECT_URI || `${req.protocol}://${req.get('host')}/api/auth/google/callback`;
  if (!clientId || !globalThis.process.env.GOOGLE_CLIENT_SECRET) {
    return res.redirect(`/?authError=${encodeURIComponent('Google login requires GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in the server environment.')}`);
  }
  const state = id('google_state');
  googleStates.set(state, true);
  const params = new URLSearchParams({ client_id: clientId, redirect_uri: redirectUri, response_type: 'code', scope: 'openid email profile', access_type: 'offline', prompt: 'select_account', state });
  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
});
app.get('/api/auth/google/callback', async (req, res) => {
  const { code, state } = req.query;
  if (!code || !state || !googleStates.has(state)) return res.status(400).send('Invalid Google OAuth state.');
  googleStates.delete(state);
  try {
    const redirectUri = globalThis.process.env.GOOGLE_REDIRECT_URI || `${req.protocol}://${req.get('host')}/api/auth/google/callback`;
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ code, client_id: globalThis.process.env.GOOGLE_CLIENT_ID, client_secret: globalThis.process.env.GOOGLE_CLIENT_SECRET, redirect_uri: redirectUri, grant_type: 'authorization_code' }) });
    const tokens = await tokenResponse.json();
    if (!tokenResponse.ok) return res.status(401).send('Google authentication failed. Check the OAuth redirect URI and credentials.');
    const profileResponse = await fetch(`https://openidconnect.googleapis.com/v1/userinfo?access_token=${encodeURIComponent(tokens.access_token)}`);
    const profile = await profileResponse.json();
    if (!profile.email || !profile.sub || profile.email_verified !== true) return res.redirect(`/?authError=${encodeURIComponent('Google did not return a verified college profile.')}`);
    const email = profile.email.toLowerCase();
    if (!isCollegeEmail(email)) return res.redirect(`/?authError=${encodeURIComponent('Please use your AIKTC college email address.')}`);
    const user = db.users.find((item) => item.googleId === profile.sub || item.email.toLowerCase() === email);
    if (!user) return res.redirect(`/?authError=${encodeURIComponent('Account not found. Please register or contact the administrator.')}`);
    if (user.role === 'faculty' && user.isAuthorized !== true) return res.redirect(`/?authError=${encodeURIComponent('This faculty account has not been authorized.')}`);
    if (!accountIsUsable(user)) return res.redirect(`/?authError=${encodeURIComponent('Your account is currently inactive. Please contact the administrator.')}`);
    if (!user.googleId) user.googleId = profile.sub;
    save();
    const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '8h' });
    const frontend = globalThis.process.env.FRONTEND_URL || 'http://localhost:5173';
    res.redirect(`${frontend}/?authToken=${encodeURIComponent(token)}`);
  } catch (error) {
    console.error('Google OAuth error:', error.message);
    res.status(502).send('Google authentication could not be completed.');
  }
});

app.get('/api/students/dashboard', auth, allow('student'), (req, res) => {
  const assignments = db.assignments.filter((item) => item.active && item.studentIds.includes(req.user.id)).map((item) => assignmentView(item, req.user.id));
  const dueSoon = assignments.filter((item) => !item.submission && new Date(item.deadline) > Date.now() && new Date(item.deadline) - Date.now() < 48 * 3600000);
  dueSoon.forEach((assignment) => { const reminderId = `deadline_${assignment.id}_${req.user.id}`; if (!db.notifications.some((item) => item.id === reminderId)) db.notifications.push({ id: reminderId, recipientId: req.user.id, title: 'Deadline reminder', message: `${assignment.title} is due soon.`, type: 'deadline', read: false, createdAt: now(), link: '/student/assignments' }); });
  if (dueSoon.length) save();
  const submissions = db.submissions.filter((item) => item.studentId === req.user.id).map((item) => ({ ...item, assignment: db.assignments.find((assignment) => assignment.id === item.assignmentId) }));
  const graded = submissions.filter((item) => item.status === 'graded');
  const average = graded.length ? Math.round(graded.reduce((sum, item) => sum + (item.marks / item.maximumMarks) * 100, 0) / graded.length) : 0;
  res.json({ user: publicUser(findUser(req.user.id)), assignments, submissions, notifications: db.notifications.filter((item) => item.recipientId === req.user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), stats: { total: assignments.length, pending: assignments.filter((item) => !item.submission).length, submitted: submissions.filter((item) => item.status === 'submitted').length, graded: graded.length, dueSoon: assignments.filter((item) => !item.submission && new Date(item.deadline) > Date.now() && new Date(item.deadline) - Date.now() < 7 * 86400000).length, average } });
});
app.get('/api/students/announcements', auth, allow('student'), (req, res) => { const subjectIds = db.subjects.filter((subject) => subject.studentIds?.includes(req.user.id)).map((subject) => subject.id); res.json({ announcements: db.announcements.filter((item) => subjectIds.includes(item.subjectId)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)) }); });
app.post('/api/students/assignments/:id/doubts', auth, allow('student'), (req, res) => { const assignment = db.assignments.find((item) => item.id === req.params.id && item.studentIds.includes(req.user.id)); if (!assignment || !req.body.message) return fail(res, 400, 'Assignment and doubt message are required.'); const doubt = { id: id('doubt'), assignmentId: assignment.id, questionId: req.body.questionId || null, studentId: req.user.id, facultyId: assignment.facultyId, message: String(req.body.message).trim(), reply: '', status: 'pending', createdAt: now(), repliedAt: null }; db.doubts.push(doubt); db.notifications.push({ id: id('notification'), recipientId: assignment.facultyId, title: 'New assignment doubt', message: `${findUser(req.user.id)?.name || 'A student'} asked a doubt on ${assignment.title}.`, type: 'doubt', read: false, createdAt: now(), link: '/faculty/doubts' }); save(); res.status(201).json({ doubt }); });
app.get('/api/students/doubts', auth, allow('student'), (req, res) => res.json({ doubts: db.doubts.filter((item) => item.studentId === req.user.id) }));
app.get('/api/students/assignments', auth, allow('student'), (req, res) => res.json({ assignments: db.assignments.filter((item) => item.active && item.studentIds.includes(req.user.id)).map((item) => assignmentView(item, req.user.id)) }));
app.get('/api/students/assignments/:id', auth, allow('student'), (req, res) => { const item = db.assignments.find((assignment) => assignment.id === req.params.id && assignment.studentIds.includes(req.user.id)); return item ? res.json({ assignment: assignmentView(item, req.user.id) }) : fail(res, 404, 'Assignment not found.'); });
app.post('/api/students/assignments/:id/quiz-submit', auth, allow('student'), (req, res) => {
  const assignment = db.assignments.find((item) => item.id === req.params.id && item.active && item.studentIds.includes(req.user.id));
  if (!assignment) return fail(res, 404, 'Assignment not found.');
  const questions = assignment.questions || [];
  if (!questions.length || !questions.every((question) => question.type === 'MCQ' || question.type === 'Multiple Choice' || (Array.isArray(question.options) && question.options.length === 4))) return fail(res, 400, 'This assignment is not an MCQ quiz.');
  let answers;
  try { answers = Object.fromEntries(Object.entries(typeof req.body.answers === 'string' ? JSON.parse(req.body.answers) : req.body.answers || {}).map(([key, value]) => [key, String(value).trim().toUpperCase()])); } catch { return fail(res, 400, 'Quiz answers could not be read.'); }
  if (questions.some((question) => !['A', 'B', 'C', 'D'].includes(answers[question.id]))) return fail(res, 400, 'Please answer every question before submitting.');
  const attempts = db.submissions.filter((item) => item.assignmentId === assignment.id && item.studentId === req.user.id);
  if (attempts.length >= assignment.attemptsAllowed) return fail(res, 400, 'You have used all allowed submission attempts.');
  const isLate = Date.now() > new Date(assignment.deadline).getTime();
  const correctAnswers = questions.filter((question) => answers[question.id] === String(question.correctAnswer || '').trim().toUpperCase()).length;
  const marks = Math.round((correctAnswers / questions.length) * assignment.maximumMarks * 100) / 100;
  const quizFileName = `${id('quiz')}.txt`;
  const submittedAt = now();
  const quizReport = [`Assignment: ${assignment.title}`, `Student: ${findUser(req.user.id)?.name || 'Student'}`, `Submitted: ${submittedAt}`, `Marks: ${marks} / ${assignment.maximumMarks}`, '', 'Multiple Choice Answers:', ...questions.map((question, index) => { const selected = answers[question.id]; const optionText = question.options?.[selected.charCodeAt(0) - 65] || ''; return [`${index + 1}. ${question.questionText}`, ...(question.options || []).map((option, optionIndex) => `   ${String.fromCharCode(65 + optionIndex)}. ${option}`), `Selected answer: ${selected}. ${optionText}`, `Correct answer: ${question.correctAnswer || '-'}`, ''].join('\n'); })].join('\n');
  fs.writeFileSync(path.join(uploadDir, quizFileName), quizReport);
  const submission = { id: id('submission'), assignmentId: assignment.id, studentId: req.user.id, file: { name: `${assignment.title}-quiz.txt`, path: quizFileName, size: fs.statSync(path.join(uploadDir, quizFileName)).size, type: 'text/plain' }, answers, comment: String(req.body.comment || ''), submittedAt, attemptNumber: attempts.length + 1, status: 'graded', isLate, marks, feedback: `Automatically graded: ${correctAnswers} of ${questions.length} correct.`, evaluatedAt: now(), maximumMarks: assignment.maximumMarks };
  db.submissions.push(submission); db.notifications.push({ id: id('notification'), recipientId: assignment.facultyId, title: 'New quiz submission received', message: `${findUser(req.user.id).name} submitted ${assignment.title}.`, type: 'submission', read: false, createdAt: now(), link: '/faculty/submissions' }); save(); res.status(201).json({ submission });
});
app.post('/api/students/assignments/:id/submit', auth, allow('student'), upload.single('file'), (req, res) => {
  const assignment = db.assignments.find((item) => item.id === req.params.id && item.active && item.studentIds.includes(req.user.id));
  if (!assignment) return fail(res, 404, 'Assignment not found.');
  const isQuiz = Boolean(req.body.answers) || (assignment.questions?.length > 0 && assignment.questions.every((question) => question.type === 'MCQ' || question.type === 'Multiple Choice'));
  let answers = {};
  if (isQuiz) {
    try { answers = Object.fromEntries(Object.entries(JSON.parse(req.body.answers || '{}')).map(([key, value]) => [key, String(value).trim().toUpperCase()])); } catch { return fail(res, 400, 'Quiz answers could not be read.'); }
    if (assignment.questions.some((question) => !['A', 'B', 'C', 'D'].includes(answers[question.id]))) return fail(res, 400, 'Please answer every question before submitting.');
  } else if (!req.file) return fail(res, 400, 'Please upload a PDF, document, presentation, or ZIP file.');
  const attempts = db.submissions.filter((item) => item.assignmentId === assignment.id && item.studentId === req.user.id);
  if (attempts.length >= assignment.attemptsAllowed) return fail(res, 400, 'You have used all allowed submission attempts.');
  const isLate = Date.now() > new Date(assignment.deadline).getTime();
  const correctAnswers = isQuiz ? assignment.questions.filter((question) => answers[question.id] === question.correctAnswer).length : 0;
  const quizMarks = isQuiz ? Math.round((correctAnswers / assignment.questions.length) * assignment.maximumMarks * 100) / 100 : null;
  const submission = { id: id('submission'), assignmentId: assignment.id, studentId: req.user.id, file: req.file ? { name: req.file.originalname, path: req.file.filename, size: req.file.size, type: req.file.mimetype } : null, answers: isQuiz ? answers : {}, comment: String(req.body.comment || ''), submittedAt: now(), attemptNumber: attempts.length + 1, status: isQuiz ? 'graded' : 'submitted', isLate, maximumMarks: assignment.maximumMarks, ...(isQuiz ? { marks: quizMarks, feedback: `Automatically graded: ${correctAnswers} of ${assignment.questions.length} correct.`, evaluatedAt: now() } : {}) };
  db.submissions.push(submission); db.notifications.push({ id: id('notification'), recipientId: assignment.facultyId, title: 'New submission received', message: `${findUser(req.user.id).name} submitted ${assignment.title}.`, type: 'submission', read: false, createdAt: now(), link: '/faculty/submissions' }); save(); res.status(201).json({ submission });
});
app.get('/api/students/submissions', auth, allow('student'), (req, res) => res.json({ submissions: db.submissions.filter((item) => item.studentId === req.user.id).map((item) => ({ ...item, assignment: db.assignments.find((a) => a.id === item.assignmentId) })) }));
app.get('/api/students/grades', auth, allow('student'), (req, res) => res.json({ grades: db.submissions.filter((item) => item.studentId === req.user.id && item.status === 'graded') }));
app.get('/api/students/notifications', auth, allow('student'), (req, res) => res.json({ notifications: db.notifications.filter((item) => item.recipientId === req.user.id) }));
app.get('/api/students/profile', auth, allow('student'), (req, res) => res.json({ user: publicUser(findUser(req.user.id)) }));
app.put('/api/students/profile', auth, allow('student'), (req, res) => { const user = findUser(req.user.id); const academicYear = ['FY', 'SY', 'TY'].includes(req.body.academicYear) ? req.body.academicYear : user.academicYear; const validSemesters = { FY: ['I', 'II'], SY: ['III', 'IV'], TY: ['V', 'VI'] }; const semester = validSemesters[academicYear]?.includes(String(req.body.semester || '').toUpperCase()) ? String(req.body.semester).toUpperCase() : user.semester; if (!validSemesters[academicYear]?.includes(semester)) return fail(res, 400, 'Please select a valid semester for your year.'); Object.assign(user, { name: req.body.name || user.name, email: req.body.email || user.email, department: req.body.department || user.department, academicYear, semester }); save(); res.json({ user: publicUser(user) }); });

app.get('/api/faculty/dashboard', auth, allow('faculty'), (req, res) => { const assignments = db.assignments.filter((item) => item.facultyId === req.user.id); const submissions = db.submissions.filter((item) => assignments.some((a) => a.id === item.assignmentId)).map((item) => { const submission = ensureSubmissionFile(item); return { ...submission, assignment: db.assignments.find((assignment) => assignment.id === submission.assignmentId), student: publicUser(findUser(submission.studentId)) }; }); res.json({ user: publicUser(findUser(req.user.id)), assignments: assignments.map((item) => assignmentView(item)), submissions, stats: { assignments: assignments.length, students: new Set(assignments.flatMap((item) => item.studentIds)).size, pending: submissions.filter((item) => item.status === 'submitted').length, graded: submissions.filter((item) => item.status === 'graded').length, upcoming: assignments.filter((item) => new Date(item.deadline) > Date.now()).length }, notifications: db.notifications.filter((item) => item.recipientId === req.user.id) }); });
app.get('/api/faculty/announcements', auth, allow('faculty'), (req, res) => res.json({ announcements: db.announcements.filter((item) => item.facultyId === req.user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)) }));
app.post('/api/faculty/announcements', auth, allow('faculty'), (req, res) => { const subject = subjectFor(req.body.subjectId); if (!subject || subject.facultyId !== req.user.id || !req.body.title || !req.body.message) return fail(res, 400, 'Choose an assigned subject and provide announcement details.'); const announcement = { id: id('announcement'), facultyId: req.user.id, subjectId: subject.id, title: String(req.body.title).trim(), message: String(req.body.message).trim(), createdAt: now() }; db.announcements.push(announcement); (subject.studentIds || []).forEach((studentId) => db.notifications.push({ id: id('notification'), recipientId: studentId, title: announcement.title, message: announcement.message, type: 'announcement', read: false, createdAt: announcement.createdAt, link: '/student/notifications' })); save(); res.status(201).json({ announcement }); });
app.get('/api/faculty/doubts', auth, allow('faculty'), (req, res) => res.json({ doubts: db.doubts.filter((item) => item.facultyId === req.user.id).map((item) => { const assignment = db.assignments.find((candidate) => candidate.id === item.assignmentId); const questionIndex = assignment?.questions?.findIndex((question) => question.id === item.questionId) ?? -1; return { ...item, questionNumber: questionIndex >= 0 ? questionIndex + 1 : null, questionText: questionIndex >= 0 ? assignment.questions[questionIndex].questionText : '', student: publicUser(findUser(item.studentId)), assignment }; }) }));
app.patch('/api/faculty/doubts/:id', auth, allow('faculty'), (req, res) => { const doubt = db.doubts.find((item) => item.id === req.params.id && item.facultyId === req.user.id); if (!doubt || !req.body.reply) return fail(res, 400, 'A reply is required.'); Object.assign(doubt, { reply: String(req.body.reply).trim(), status: req.body.status === 'resolved' ? 'resolved' : 'answered', repliedAt: now() }); db.notifications.push({ id: id('notification'), recipientId: doubt.studentId, title: 'Faculty replied to your doubt', message: doubt.reply, type: 'doubt', read: false, createdAt: now(), link: '/student/notifications' }); save(); res.json({ doubt }); });
app.get('/api/faculty/assignments', auth, allow('faculty'), (req, res) => res.json({ assignments: db.assignments.filter((item) => item.facultyId === req.user.id).map((item) => assignmentView(item)) }));
app.post('/api/faculty/assignments', auth, allow('faculty'), (req, res) => { const { title, subjectId, description, instructions, deadline, maximumMarks, studentIds, targetClass, allowedFileTypes, maxFileSize, attemptsAllowed, questions } = req.body; if (!title || !subjectId || !deadline || !maximumMarks) return fail(res, 400, 'Title, subject, deadline, and maximum marks are required.'); const subject = subjectFor(subjectId); if (!subject || !subject.active || subject.facultyId !== req.user.id) return fail(res, 403, 'You can only create assignments for your assigned subjects.'); const questionError = validateQuestions(questions, maximumMarks); if (questionError) return fail(res, 400, questionError); const classSemesters = targetClass === 'FY' ? ['I', 'II'] : targetClass === 'SY' ? ['III', 'IV'] : targetClass === 'TY' ? ['V', 'VI'] : null; const classStudents = classSemesters ? db.users.filter((user) => user.role === 'student' && classSemesters.includes(String(user.semester || '').toUpperCase())) : []; const students = classSemesters ? classStudents.map((student) => student.id) : Array.isArray(studentIds) && studentIds.length ? studentIds : (subject.studentIds || []); if (students.some((studentId) => { const student = findUser(studentId); return !student || student.role !== 'student'; })) return fail(res, 400, 'Assigned students must be valid student accounts.'); const assignment = { id: id('assignment'), title, subjectId, description: description || '', instructions: instructions || '', deadline, maximumMarks: Number(maximumMarks), facultyId: req.user.id, targetClass: targetClass || 'all', studentIds: students, questions: questions.map(normalizeQuestion), allowedFileTypes: allowedFileTypes || ['pdf', 'docx', 'zip'], maxFileSize: Number(maxFileSize || 10), attemptsAllowed: Number(attemptsAllowed || 1), resources: [], active: true, createdAt: now(), updatedAt: now() }; db.assignments.push(assignment); students.forEach((studentId) => db.notifications.push({ id: id('notification'), recipientId: studentId, title: 'New assignment posted', message: `${title} has been assigned to you.`, type: 'assignment', read: false, createdAt: now(), link: `/student/assignments/${assignment.id}` })); save(); res.status(201).json({ assignment: assignmentView(assignment) }); });
app.put('/api/faculty/assignments/:id', auth, allow('faculty'), (req, res) => { const assignment = db.assignments.find((item) => item.id === req.params.id && item.facultyId === req.user.id); if (!assignment) return fail(res, 404, 'Assignment not found.'); const subject = subjectFor(req.body.subjectId || assignment.subjectId); if (!subject || subject.facultyId !== req.user.id) return fail(res, 403, 'You can only use your assigned subjects.'); const maximumMarks = Number(req.body.maximumMarks || assignment.maximumMarks); if (req.body.questions) { const questionError = validateQuestions(req.body.questions, maximumMarks); if (questionError) return fail(res, 400, questionError); assignment.questions = req.body.questions.map(normalizeQuestion); } Object.assign(assignment, { title: req.body.title || assignment.title, subjectId: subject.id, description: req.body.description ?? assignment.description, instructions: req.body.instructions ?? assignment.instructions, deadline: req.body.deadline || assignment.deadline, maximumMarks, allowedFileTypes: req.body.allowedFileTypes || assignment.allowedFileTypes, maxFileSize: Number(req.body.maxFileSize || assignment.maxFileSize), attemptsAllowed: Number(req.body.attemptsAllowed || assignment.attemptsAllowed), studentIds: Array.isArray(req.body.studentIds) ? req.body.studentIds : assignment.studentIds, updatedAt: now() }); save(); res.json({ assignment: assignmentView(assignment) }); });
app.delete('/api/faculty/assignments/:id', auth, allow('faculty'), (req, res) => { const assignment = db.assignments.find((item) => item.id === req.params.id && item.facultyId === req.user.id); if (!assignment) return fail(res, 404, 'Assignment not found.'); assignment.active = false; assignment.updatedAt = now(); save(); res.json({ message: 'Assignment deactivated.' }); });
app.get('/api/faculty/subjects', auth, allow('faculty'), (req, res) => res.json({ subjects: db.subjects.filter((item) => item.facultyId === req.user.id && item.active) }));
app.post('/api/question-banks/import', auth, allow('faculty'), upload.single('file'), async (req, res) => {
  if (!req.file) return fail(res, 400, 'Please upload a PDF, DOCX, or Excel question bank.');
  const extension = path.extname(req.file.originalname).slice(1).toLowerCase();
  if (!['pdf', 'docx', 'xlsx', 'xls'].includes(extension)) { fs.unlinkSync(req.file.path); return fail(res, 400, 'Only PDF, DOCX, XLSX, and XLS question banks are supported.'); }
  if (!req.file.size) { fs.unlinkSync(req.file.path); return fail(res, 400, 'The question bank file is empty.'); }
  try {
    const buffer = fs.readFileSync(req.file.path);
    let result;
    if (extension === 'xlsx' || extension === 'xls') {
      const questions = parseExcelQuestionBank(buffer);
      fs.unlinkSync(req.file.path);
      if (!questions.length) return fail(res, 400, 'No readable questions were found in the spreadsheet.');
      return res.json({ questions });
    }
    if (extension === 'pdf') {
      const parser = new PDFParse({ data: buffer });
      result = await parser.getText();
      await parser.destroy();
    } else {
      result = await mammoth.extractRawText({ buffer });
    }
    const questions = parseQuestionBank(result.text || '');
    fs.unlinkSync(req.file.path);
    if (!questions.length) return fail(res, 400, 'No readable questions were found in the document.');
    res.json({ questions });
  } catch (error) {
    if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    console.error('Question-bank import error:', error.message);
    return fail(res, 400, 'The question bank could not be read. Please check that it is a valid PDF or DOCX file.');
  }
});
app.get('/api/faculty/students', auth, allow('faculty'), (req, res) => { const subjectIds = db.subjects.filter((item) => item.facultyId === req.user.id).map((item) => item.id); const studentIds = [...new Set([...db.subjects.filter((item) => subjectIds.includes(item.id)).flatMap((item) => item.studentIds || []), ...db.assignments.filter((item) => item.facultyId === req.user.id && subjectIds.includes(item.subjectId)).flatMap((item) => item.studentIds)])]; res.json({ students: studentIds.map((studentId) => publicUser(findUser(studentId))).filter(Boolean) }); });
app.get('/api/faculty/reports', auth, allow('faculty'), (req, res) => { const assignments = db.assignments.filter((item) => item.facultyId === req.user.id); const submissions = db.submissions.filter((item) => assignments.some((assignment) => assignment.id === item.assignmentId)); const graded = submissions.filter((item) => item.status === 'graded'); res.json({ report: { submissionRate: assignments.length ? Math.round((submissions.length / (assignments.reduce((sum, item) => sum + item.studentIds.length, 0) || 1)) * 100) : 0, pending: submissions.filter((item) => item.status === 'submitted').length, averageMarks: graded.length ? Math.round(graded.reduce((sum, item) => sum + (item.marks / item.maximumMarks) * 100, 0) / graded.length) : 0, completion: assignments.map((item) => ({ title: item.title, submitted: submissions.filter((submission) => submission.assignmentId === item.id).length, total: item.studentIds.length })) } }); });
app.get('/api/faculty/submissions', auth, allow('faculty'), (req, res) => { const owned = db.assignments.filter((item) => item.facultyId === req.user.id).map((item) => item.id); res.json({ submissions: db.submissions.filter((item) => owned.includes(item.assignmentId)).map((item) => { const submission = ensureSubmissionFile(item); return { ...submission, assignment: db.assignments.find((a) => a.id === submission.assignmentId), student: publicUser(findUser(submission.studentId)) }; }) }); });
app.get('/api/faculty/submissions/:id', auth, allow('faculty'), (req, res) => { const submission = db.submissions.find((item) => item.id === req.params.id); const assignment = submission && db.assignments.find((item) => item.id === submission.assignmentId && item.facultyId === req.user.id); return submission && assignment ? res.json({ submission: { ...submission, assignment, student: publicUser(findUser(submission.studentId)) } }) : fail(res, 404, 'Submission not found.'); });
app.get('/api/files/:filename', auth, (req, res) => { const submission = db.submissions.find((item) => item.file?.path === req.params.filename); if (!submission || (req.user.role === 'student' && submission.studentId !== req.user.id) || (req.user.role === 'faculty' && db.assignments.find((item) => item.id === submission.assignmentId)?.facultyId !== req.user.id)) return fail(res, 403, 'You cannot access this file.'); res.download(path.join(uploadDir, req.params.filename), submission.file.name); });
app.post('/api/faculty/submissions/:id/evaluate', auth, allow('faculty'), (req, res) => { const submission = db.submissions.find((item) => item.id === req.params.id); const assignment = submission && db.assignments.find((item) => item.id === submission.assignmentId && item.facultyId === req.user.id); if (!submission || !assignment) return fail(res, 404, 'Submission not found.'); const marks = Number(req.body.marks); if (!Number.isFinite(marks) || marks < 0 || marks > assignment.maximumMarks) return fail(res, 400, 'Marks must be within the assignment maximum.'); Object.assign(submission, { marks, feedback: String(req.body.feedback || ''), status: 'graded', evaluatedBy: req.user.id, evaluatedAt: now(), maximumMarks: assignment.maximumMarks }); db.notifications.push({ id: id('notification'), recipientId: submission.studentId, title: 'Assignment graded', message: `${assignment.title} has been graded.`, type: 'grade', read: false, createdAt: now(), link: '/student/grades' }); save(); res.json({ submission }); });
app.post('/api/faculty/submissions/:id/resubmission', auth, allow('faculty'), (req, res) => { const submission = db.submissions.find((item) => item.id === req.params.id); const assignment = submission && db.assignments.find((item) => item.id === submission.assignmentId && item.facultyId === req.user.id); if (!submission || !assignment) return fail(res, 404, 'Submission not found.'); submission.status = 'resubmission_required'; db.notifications.push({ id: id('notification'), recipientId: submission.studentId, title: 'Resubmission requested', message: `Please resubmit ${assignment.title}.`, type: 'resubmission', read: false, createdAt: now(), link: `/student/assignments/${assignment.id}` }); save(); res.json({ submission }); });
app.get('/api/admin/dashboard', auth, allow('admin'), (_req, res) => res.json({ stats: { students: db.users.filter((item) => item.role === 'student').length, faculty: db.users.filter((item) => item.role === 'faculty').length, subjects: db.subjects.length, assignments: db.assignments.length, submissions: db.submissions.length } }));
app.get('/api/admin/users', auth, allow('admin'), (req, res) => res.json({ users: db.users.filter((item) => !req.query.role || item.role === req.query.role).map(publicUser) }));
app.post('/api/admin/users', auth, allow('admin'), async (req, res) => { const { name, email, password, facultyId, department } = req.body; const normalizedEmail = String(email || '').trim().toLowerCase(); if (!name || !normalizedEmail || !password) return fail(res, 400, 'Name, AIKTC email, and password are required.'); if (!isCollegeEmail(normalizedEmail)) return fail(res, 400, 'Please use an AIKTC college email address.'); if (studentDetails(normalizedEmail)) return fail(res, 400, 'Student accounts must be created through student registration.'); if (db.users.some((item) => item.email.toLowerCase() === normalizedEmail)) return fail(res, 409, 'This college email is already registered.'); const user = { id: id('u'), name: name.trim(), username: normalizedEmail.split('@')[0], email: normalizedEmail, role: 'faculty', facultyId: facultyId || `FAC-${String(db.users.length).padStart(3, '0')}`, department: department || 'Information Technology', passwordHash: await bcrypt.hash(password, 10), isActive: true, isAuthorized: true, createdAt: now(), updatedAt: now() }; db.users.push(user); save(); res.status(201).json({ user: publicUser(user) }); });
app.put('/api/admin/users/:id', auth, allow('admin'), (req, res) => { const user = findUser(req.params.id); if (!user || user.role === 'admin') return fail(res, 404, 'User not found.'); if (req.body.email && !isCollegeEmail(req.body.email)) return fail(res, 400, 'Please use an AIKTC college email address.'); Object.assign(user, { name: req.body.name || user.name, email: req.body.email?.trim().toLowerCase() || user.email, facultyId: req.body.facultyId || user.facultyId, department: req.body.department || user.department, isActive: req.body.isActive ?? req.body.active ?? user.isActive ?? user.active, isAuthorized: req.body.isAuthorized ?? user.isAuthorized, updatedAt: now() }); user.active = user.isActive; save(); res.json({ user: publicUser(user) }); });
app.get('/api/admin/subjects', auth, allow('admin'), (_req, res) => res.json({ subjects: db.subjects }));
app.post('/api/admin/subjects', auth, allow('admin'), (req, res) => { const academicYear = ['FY', 'SY', 'TY'].includes(req.body.academicYear) ? req.body.academicYear : 'TY'; const subject = { id: id('subject'), name: req.body.name, code: req.body.code, academicYear, facultyId: req.body.facultyId || null, studentIds: db.users.filter((user) => user.role === 'student' && user.academicYear === academicYear).map((user) => user.id), active: true, createdAt: now() }; if (!subject.name || !subject.code) return fail(res, 400, 'Subject name and code are required.'); if (!isFacultyId(subject.facultyId)) return fail(res, 400, 'Subjects can only be assigned to faculty accounts.'); db.subjects.push(subject); save(); res.status(201).json({ subject }); });
app.put('/api/admin/subjects/:id', auth, allow('admin'), (req, res) => { const subject = db.subjects.find((item) => item.id === req.params.id); if (!subject) return fail(res, 404, 'Subject not found.'); const facultyId = req.body.facultyId ?? subject.facultyId; const academicYear = req.body.academicYear ?? subject.academicYear ?? 'TY'; if (!['FY', 'SY', 'TY'].includes(academicYear)) return fail(res, 400, 'Subject class must be FY, SY, or TY.'); if (!isFacultyId(facultyId)) return fail(res, 400, 'Subjects can only be assigned to faculty accounts.'); Object.assign(subject, { name: req.body.name || subject.name, code: req.body.code || subject.code, academicYear, facultyId, studentIds: db.users.filter((user) => user.role === 'student' && user.academicYear === academicYear).map((user) => user.id), active: req.body.active ?? subject.active }); save(); res.json({ subject }); });
app.get('/api/admin/assignments', auth, allow('admin'), (_req, res) => res.json({ assignments: db.assignments.map((item) => assignmentView(item)) }));
app.get('/api/admin/submissions', auth, allow('admin'), (_req, res) => res.json({ submissions: db.submissions.map((item) => ({ ...item, assignment: db.assignments.find((assignment) => assignment.id === item.assignmentId), student: publicUser(findUser(item.studentId)), faculty: publicUser(findUser(db.assignments.find((assignment) => assignment.id === item.assignmentId)?.facultyId)) })) }));
app.get('/api/notifications', auth, (req, res) => res.json({ notifications: db.notifications.filter((item) => item.recipientId === req.user.id) }));
app.patch('/api/notifications/:id/read', auth, (req, res) => { const notification = db.notifications.find((item) => item.id === req.params.id && item.recipientId === req.user.id); if (!notification) return fail(res, 404, 'Notification not found.'); notification.read = true; save(); res.json({ notification }); });

app.use((error, _req, res, next) => { void next; if (error instanceof multer.MulterError) return fail(res, 400, 'The uploaded file is too large.'); return fail(res, 500, 'Unexpected server error.'); });
app.listen(PORT, '0.0.0.0', () => console.log(`AssignTrack API running on http://0.0.0.0:${PORT}`));
