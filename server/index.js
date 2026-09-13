import cors from 'cors';
import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, 'data');
const uploadDir = path.join(__dirname, 'uploads');
const dbFile = path.join(dataDir, 'assigntrack.json');
const PORT = Number(globalThis.process.env.PORT || 5000);
const JWT_SECRET = globalThis.process.env.JWT_SECRET || 'assigntrack-development-secret';

fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(uploadDir, { recursive: true });

const id = (prefix) => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
const now = () => new Date().toISOString();

function createSeed() {
  const users = [
    { id: 'u_admin', name: 'System Administrator', username: 'admin', email: 'admin@assigntrack.local', passwordHash: bcrypt.hashSync('Admin@123', 10), role: 'admin', active: true, createdAt: now() },
    { id: 'u_faculty', name: 'Dr. Ayesha Khan', username: 'faculty', email: 'faculty@assigntrack.local', passwordHash: bcrypt.hashSync('Faculty@123', 10), role: 'faculty', facultyId: 'FAC-001', department: 'Information Technology', active: true, createdAt: now() },
    { id: 'u_student', name: 'Shahbaz Anjum', username: 'student', email: 'student@assigntrack.local', passwordHash: bcrypt.hashSync('Student@123', 10), role: 'student', studentId: 'STU-001', course: 'BSc Information Technology', department: 'Information Technology', semester: 'VI', active: true, createdAt: now() },
    { id: 'u_student2', name: 'Mira Desai', username: 'mira', email: 'mira@assigntrack.local', passwordHash: bcrypt.hashSync('Student@123', 10), role: 'student', studentId: 'STU-002', course: 'BSc Information Technology', department: 'Information Technology', semester: 'VI', active: true, createdAt: now() },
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
  return { users, subjects, assignments, submissions, notifications, activities: [] };
}

function loadDb() {
  if (!fs.existsSync(dbFile)) {
    const seed = createSeed();
    fs.writeFileSync(dbFile, JSON.stringify(seed, null, 2));
    return seed;
  }
  return JSON.parse(fs.readFileSync(dbFile, 'utf8'));
}

let db = loadDb();
const save = () => fs.writeFileSync(dbFile, JSON.stringify(db, null, 2));
const publicUser = (user) => {
  const safeUser = { ...user };
  delete safeUser.passwordHash;
  return safeUser;
};
const findUser = (userId) => db.users.find((user) => user.id === userId);
const subjectFor = (subjectId) => db.subjects.find((subject) => subject.id === subjectId);
const assignmentView = (assignment, studentId) => ({
  ...assignment,
  subject: subjectFor(assignment.subjectId),
  faculty: publicUser(findUser(assignment.facultyId) || {}),
  submission: db.submissions.filter((item) => item.assignmentId === assignment.id && (!studentId || item.studentId === studentId)).sort((a, b) => b.attemptNumber - a.attemptNumber)[0] || null,
});
const fail = (res, status, message) => res.status(status).json({ message });

function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return fail(res, 401, 'Authentication required.');
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    if (!findUser(req.user.id)?.active) return fail(res, 401, 'This account is inactive.');
    next();
  } catch {
    return fail(res, 401, 'Your session has expired.');
  }
}

const allow = (...roles) => (req, res, next) => roles.includes(req.user.role) ? next() : fail(res, 403, 'You do not have permission for this action.');

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (_req, file, callback) => callback(null, `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`),
});
const upload = multer({ storage, limits: { fileSize: 20 * 1024 * 1024 }, fileFilter: (_req, file, callback) => {
  const allowed = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'zip'];
  const extension = path.extname(file.originalname).slice(1).toLowerCase();
  callback(null, allowed.includes(extension));
} });

const app = express();
app.use(cors());
app.use(express.json());

app.post('/api/auth/login', async (req, res) => {
  const identity = String(req.body.username || req.body.email || '').trim().toLowerCase();
  const user = db.users.find((item) => item.username.toLowerCase() === identity || item.email.toLowerCase() === identity);
  if (!user || !user.active || !(await bcrypt.compare(String(req.body.password || ''), user.passwordHash))) return fail(res, 401, 'Invalid username or password.');
  const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '8h' });
  res.json({ token, user: publicUser(user) });
});

app.post('/api/auth/register', async (req, res) => {
  const { name, username, email, password } = req.body;
  if (!name || !username || !email || !password) return fail(res, 400, 'All fields are required.');
  if (db.users.some((user) => user.username.toLowerCase() === username.toLowerCase() || user.email.toLowerCase() === email.toLowerCase())) return fail(res, 409, 'Username or email already exists.');
  const user = { id: id('u'), name: name.trim(), username: username.trim(), email: email.trim(), passwordHash: await bcrypt.hash(password, 10), role: 'student', studentId: `STU-${String(db.users.length).padStart(3, '0')}`, course: 'BSc Information Technology', department: 'Information Technology', semester: 'VI', active: true, createdAt: now() };
  db.users.push(user); save(); res.status(201).json({ user: publicUser(user) });
});
app.get('/api/auth/me', auth, (req, res) => res.json({ user: publicUser(findUser(req.user.id)) }));
app.post('/api/auth/logout', (_req, res) => res.json({ message: 'Logged out.' }));

app.get('/api/students/dashboard', auth, allow('student'), (req, res) => {
  const assignments = db.assignments.filter((item) => item.active && item.studentIds.includes(req.user.id)).map((item) => assignmentView(item, req.user.id));
  const submissions = db.submissions.filter((item) => item.studentId === req.user.id);
  const graded = submissions.filter((item) => item.status === 'graded');
  const average = graded.length ? Math.round(graded.reduce((sum, item) => sum + (item.marks / item.maximumMarks) * 100, 0) / graded.length) : 0;
  res.json({ user: publicUser(findUser(req.user.id)), assignments, submissions, notifications: db.notifications.filter((item) => item.recipientId === req.user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), stats: { total: assignments.length, pending: assignments.filter((item) => !item.submission).length, submitted: submissions.length, graded: graded.length, dueSoon: assignments.filter((item) => !item.submission && new Date(item.deadline) - Date.now() < 7 * 86400000).length, average } });
});
app.get('/api/students/assignments', auth, allow('student'), (req, res) => res.json({ assignments: db.assignments.filter((item) => item.active && item.studentIds.includes(req.user.id)).map((item) => assignmentView(item, req.user.id)) }));
app.get('/api/students/assignments/:id', auth, allow('student'), (req, res) => { const item = db.assignments.find((assignment) => assignment.id === req.params.id && assignment.studentIds.includes(req.user.id)); return item ? res.json({ assignment: assignmentView(item, req.user.id) }) : fail(res, 404, 'Assignment not found.'); });
app.post('/api/students/assignments/:id/submit', auth, allow('student'), upload.single('file'), (req, res) => {
  const assignment = db.assignments.find((item) => item.id === req.params.id && item.active && item.studentIds.includes(req.user.id));
  if (!assignment) return fail(res, 404, 'Assignment not found.');
  if (!req.file) return fail(res, 400, 'Please upload a PDF, document, presentation, or ZIP file.');
  const attempts = db.submissions.filter((item) => item.assignmentId === assignment.id && item.studentId === req.user.id);
  if (attempts.length >= assignment.attemptsAllowed) return fail(res, 400, 'You have used all allowed submission attempts.');
  if (Date.now() > new Date(assignment.deadline).getTime()) return fail(res, 400, 'The submission deadline has passed.');
  const submission = { id: id('submission'), assignmentId: assignment.id, studentId: req.user.id, file: { name: req.file.originalname, path: req.file.filename, size: req.file.size, type: req.file.mimetype }, comment: String(req.body.comment || ''), submittedAt: now(), attemptNumber: attempts.length + 1, status: 'submitted', maximumMarks: assignment.maximumMarks };
  db.submissions.push(submission); db.notifications.push({ id: id('notification'), recipientId: assignment.facultyId, title: 'New submission received', message: `${findUser(req.user.id).name} submitted ${assignment.title}.`, type: 'submission', read: false, createdAt: now(), link: '/faculty/submissions' }); save(); res.status(201).json({ submission });
});
app.get('/api/students/submissions', auth, allow('student'), (req, res) => res.json({ submissions: db.submissions.filter((item) => item.studentId === req.user.id).map((item) => ({ ...item, assignment: db.assignments.find((a) => a.id === item.assignmentId) })) }));
app.get('/api/students/grades', auth, allow('student'), (req, res) => res.json({ grades: db.submissions.filter((item) => item.studentId === req.user.id && item.status === 'graded') }));
app.get('/api/students/notifications', auth, allow('student'), (req, res) => res.json({ notifications: db.notifications.filter((item) => item.recipientId === req.user.id) }));
app.get('/api/students/profile', auth, allow('student'), (req, res) => res.json({ user: publicUser(findUser(req.user.id)) }));
app.put('/api/students/profile', auth, allow('student'), (req, res) => { const user = findUser(req.user.id); Object.assign(user, { name: req.body.name || user.name, email: req.body.email || user.email, course: req.body.course || user.course, department: req.body.department || user.department, semester: req.body.semester || user.semester }); save(); res.json({ user: publicUser(user) }); });

app.get('/api/faculty/dashboard', auth, allow('faculty'), (req, res) => { const assignments = db.assignments.filter((item) => item.facultyId === req.user.id); const submissions = db.submissions.filter((item) => assignments.some((a) => a.id === item.assignmentId)); res.json({ user: publicUser(findUser(req.user.id)), assignments: assignments.map((item) => assignmentView(item)), submissions, stats: { assignments: assignments.length, students: new Set(assignments.flatMap((item) => item.studentIds)).size, pending: submissions.filter((item) => item.status === 'submitted').length, graded: submissions.filter((item) => item.status === 'graded').length, upcoming: assignments.filter((item) => new Date(item.deadline) > Date.now()).length }, notifications: db.notifications.filter((item) => item.recipientId === req.user.id) }); });
app.get('/api/faculty/assignments', auth, allow('faculty'), (req, res) => res.json({ assignments: db.assignments.filter((item) => item.facultyId === req.user.id).map((item) => assignmentView(item)) }));
app.post('/api/faculty/assignments', auth, allow('faculty'), (req, res) => { const { title, subjectId, description, instructions, deadline, maximumMarks, studentIds, allowedFileTypes, maxFileSize, attemptsAllowed } = req.body; if (!title || !subjectId || !deadline || !maximumMarks) return fail(res, 400, 'Title, subject, deadline, and maximum marks are required.'); const students = Array.isArray(studentIds) && studentIds.length ? studentIds : (subjectFor(subjectId)?.studentIds || []); const assignment = { id: id('assignment'), title, subjectId, description: description || '', instructions: instructions || '', deadline, maximumMarks: Number(maximumMarks), facultyId: req.user.id, studentIds: students, allowedFileTypes: allowedFileTypes || ['pdf', 'docx', 'zip'], maxFileSize: Number(maxFileSize || 10), attemptsAllowed: Number(attemptsAllowed || 1), resources: [], active: true, createdAt: now(), updatedAt: now() }; db.assignments.push(assignment); students.forEach((studentId) => db.notifications.push({ id: id('notification'), recipientId: studentId, title: 'New assignment posted', message: `${title} has been assigned to you.`, type: 'assignment', read: false, createdAt: now(), link: `/student/assignments/${assignment.id}` })); save(); res.status(201).json({ assignment: assignmentView(assignment) }); });
app.get('/api/faculty/submissions', auth, allow('faculty'), (req, res) => { const owned = db.assignments.filter((item) => item.facultyId === req.user.id).map((item) => item.id); res.json({ submissions: db.submissions.filter((item) => owned.includes(item.assignmentId)).map((item) => ({ ...item, assignment: db.assignments.find((a) => a.id === item.assignmentId), student: publicUser(findUser(item.studentId)) })) }); });
app.get('/api/faculty/submissions/:id', auth, allow('faculty'), (req, res) => { const submission = db.submissions.find((item) => item.id === req.params.id); const assignment = submission && db.assignments.find((item) => item.id === submission.assignmentId && item.facultyId === req.user.id); return submission && assignment ? res.json({ submission: { ...submission, assignment, student: publicUser(findUser(submission.studentId)) } }) : fail(res, 404, 'Submission not found.'); });
app.get('/api/files/:filename', auth, (req, res) => { const submission = db.submissions.find((item) => item.file.path === req.params.filename); if (!submission || (req.user.role === 'student' && submission.studentId !== req.user.id) || (req.user.role === 'faculty' && db.assignments.find((item) => item.id === submission.assignmentId)?.facultyId !== req.user.id)) return fail(res, 403, 'You cannot access this file.'); res.download(path.join(uploadDir, req.params.filename), submission.file.name); });
app.post('/api/faculty/submissions/:id/evaluate', auth, allow('faculty'), (req, res) => { const submission = db.submissions.find((item) => item.id === req.params.id); const assignment = submission && db.assignments.find((item) => item.id === submission.assignmentId && item.facultyId === req.user.id); if (!submission || !assignment) return fail(res, 404, 'Submission not found.'); const marks = Number(req.body.marks); if (!Number.isFinite(marks) || marks < 0 || marks > assignment.maximumMarks) return fail(res, 400, 'Marks must be within the assignment maximum.'); Object.assign(submission, { marks, feedback: String(req.body.feedback || ''), status: 'graded', evaluatedBy: req.user.id, evaluatedAt: now(), maximumMarks: assignment.maximumMarks }); db.notifications.push({ id: id('notification'), recipientId: submission.studentId, title: 'Assignment graded', message: `${assignment.title} has been graded.`, type: 'grade', read: false, createdAt: now(), link: '/student/grades' }); save(); res.json({ submission }); });
app.post('/api/faculty/submissions/:id/resubmission', auth, allow('faculty'), (req, res) => { const submission = db.submissions.find((item) => item.id === req.params.id); const assignment = submission && db.assignments.find((item) => item.id === submission.assignmentId && item.facultyId === req.user.id); if (!submission || !assignment) return fail(res, 404, 'Submission not found.'); submission.status = 'resubmission_required'; db.notifications.push({ id: id('notification'), recipientId: submission.studentId, title: 'Resubmission requested', message: `Please resubmit ${assignment.title}.`, type: 'resubmission', read: false, createdAt: now(), link: `/student/assignments/${assignment.id}` }); save(); res.json({ submission }); });
app.get('/api/admin/dashboard', auth, allow('admin'), (_req, res) => res.json({ stats: { students: db.users.filter((item) => item.role === 'student').length, faculty: db.users.filter((item) => item.role === 'faculty').length, subjects: db.subjects.length, assignments: db.assignments.length, submissions: db.submissions.length } }));
app.get('/api/admin/users', auth, allow('admin'), (req, res) => res.json({ users: db.users.filter((item) => !req.query.role || item.role === req.query.role).map(publicUser) }));
app.post('/api/admin/users', auth, allow('admin'), async (req, res) => { const { name, username, email, password, role } = req.body; if (!name || !username || !email || !password || !['student', 'faculty'].includes(role)) return fail(res, 400, 'Name, username, email, password, and valid role are required.'); if (db.users.some((item) => item.username === username || item.email === email)) return fail(res, 409, 'Username or email already exists.'); const user = { id: id('u'), name, username, email, role, passwordHash: await bcrypt.hash(password, 10), active: true, createdAt: now() }; if (role === 'student') Object.assign(user, { studentId: `STU-${String(db.users.length).padStart(3, '0')}`, course: 'BSc Information Technology', department: 'Information Technology', semester: 'VI' }); else Object.assign(user, { facultyId: `FAC-${String(db.users.length).padStart(3, '0')}`, department: 'Information Technology' }); db.users.push(user); save(); res.status(201).json({ user: publicUser(user) }); });
app.put('/api/admin/users/:id', auth, allow('admin'), (req, res) => { const user = findUser(req.params.id); if (!user || user.role === 'admin') return fail(res, 404, 'User not found.'); Object.assign(user, { name: req.body.name || user.name, email: req.body.email || user.email, active: req.body.active ?? user.active }); save(); res.json({ user: publicUser(user) }); });
app.get('/api/admin/subjects', auth, allow('admin'), (_req, res) => res.json({ subjects: db.subjects }));
app.post('/api/admin/subjects', auth, allow('admin'), (req, res) => { const subject = { id: id('subject'), name: req.body.name, code: req.body.code, facultyId: req.body.facultyId || null, studentIds: req.body.studentIds || [], active: true, createdAt: now() }; if (!subject.name || !subject.code) return fail(res, 400, 'Subject name and code are required.'); db.subjects.push(subject); save(); res.status(201).json({ subject }); });
app.put('/api/admin/subjects/:id', auth, allow('admin'), (req, res) => { const subject = db.subjects.find((item) => item.id === req.params.id); if (!subject) return fail(res, 404, 'Subject not found.'); Object.assign(subject, { name: req.body.name || subject.name, code: req.body.code || subject.code, facultyId: req.body.facultyId ?? subject.facultyId, studentIds: req.body.studentIds ?? subject.studentIds, active: req.body.active ?? subject.active }); save(); res.json({ subject }); });
app.get('/api/admin/assignments', auth, allow('admin'), (_req, res) => res.json({ assignments: db.assignments.map((item) => assignmentView(item)) }));
app.get('/api/notifications', auth, (req, res) => res.json({ notifications: db.notifications.filter((item) => item.recipientId === req.user.id) }));
app.patch('/api/notifications/:id/read', auth, (req, res) => { const notification = db.notifications.find((item) => item.id === req.params.id && item.recipientId === req.user.id); if (!notification) return fail(res, 404, 'Notification not found.'); notification.read = true; save(); res.json({ notification }); });

app.use((error, _req, res, next) => { void next; if (error instanceof multer.MulterError) return fail(res, 400, 'The uploaded file is too large.'); return fail(res, 500, 'Unexpected server error.'); });
app.listen(PORT, '0.0.0.0', () => console.log(`AssignTrack API running on http://0.0.0.0:${PORT}`));
