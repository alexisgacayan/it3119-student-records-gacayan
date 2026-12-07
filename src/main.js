import { supabase } from './supabaseClient.js';

const authSection = document.getElementById('auth-section');
const dashboardSection = document.getElementById('dashboard-section');
const loginForm = document.getElementById('login-form');
const logoutBtn = document.getElementById('logout-btn');
const userEmailSpan = document.getElementById('user-email');

const studentForm = document.getElementById('student-form');
const studentNoInput = document.getElementById('student-no-input');
const firstNameInput = document.getElementById('first-name-input');
const lastNameInput = document.getElementById('last-name-input');
const yearLevelInput = document.getElementById('year-level-input');
const emailStudentInput = document.getElementById('email-student-input');
const courseSelect = document.getElementById('course-select');
const refreshBtn = document.getElementById('refresh-btn');
const studentsList = document.getElementById('students-list');
const statusMessage = document.getElementById('status-message');

function setStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.style.color = isError ? 'crimson' : 'inherit';
}

function toggleUI(session) {
  const signedIn = Boolean(session?.user);
  authSection.hidden = signedIn;
  dashboardSection.hidden = !signedIn;
  userEmailSpan.textContent = signedIn ? `Signed in as ${session.user.email}` : '';
}

async function loadCourses() {
  const { data, error } = await supabase
    .from('courses')
    .select('course_id, course_code, course_name')
    .order('course_id');

  if (error) {
    setStatus(error.message, true);
    return;
  }

  courseSelect.innerHTML = '<option value="">-- Select Course --</option>';
  (data || []).forEach((c) => {
    const opt = document.createElement('option');
    opt.value = c.course_id;
    opt.dataset.code = c.course_code ?? '';
    opt.textContent = `${c.course_code} - ${c.course_name}`;
    courseSelect.appendChild(opt);
  });
}

async function loadStudents() {
  studentsList.innerHTML = '<li>Loading...</li>';
  const { data, error } = await supabase
    .from('students')
    .select('id, student_no, first_name, last_name, course, year_level, email, course_id')
    .order('id');

  if (error) {
    studentsList.innerHTML = '';
    setStatus(error.message, true);
    return;
  }

  studentsList.innerHTML = '';
  if (!data || data.length === 0) {
    studentsList.innerHTML = '<li>No student records found.</li>';
    return;
  }

  data.forEach((row) => {
    const li = document.createElement('li');
    const label = document.createElement('span');
    label.textContent =
      `${row.student_no} | ${row.first_name} ${row.last_name} | ${row.course ?? ''} | Year ${row.year_level ?? ''}`;

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', () => deleteStudent(row.id));

    li.append(label, ' ', delBtn);
    studentsList.appendChild(li);
  });
}

async function deleteStudent(id) {
  const { error } = await supabase.from('students').delete().eq('id', id);
  if (error) {
    setStatus(error.message, true);
    return;
  }
  setStatus('Student deleted.');
  await loadStudents();
}

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  setStatus('Signing in...');
  const email = document.getElementById('email-input').value.trim();
  const password = document.getElementById('password-input').value;
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) setStatus(error.message, true);
  else setStatus('Signed in.');
});

logoutBtn.addEventListener('click', async () => {
  await supabase.auth.signOut();
  setStatus('Signed out.');
});

studentForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  setStatus('Saving student...');

  const selectedOption = courseSelect.options[courseSelect.selectedIndex];
  const payload = {
    student_no: studentNoInput.value.trim(),
    first_name: firstNameInput.value.trim(),
    last_name: lastNameInput.value.trim(),
    year_level: yearLevelInput.value.trim(),
    email: emailStudentInput.value.trim() || null,
    course: selectedOption?.dataset?.code || null,
    course_id: courseSelect.value ? Number(courseSelect.value) : null,
  };

  const { error } = await supabase.from('students').insert(payload);
  if (error) {
    setStatus(error.message, true);
    return;
  }

  studentForm.reset();
  setStatus('Student saved.');
  await loadStudents();
});

refreshBtn.addEventListener('click', async () => {
  await loadCourses();
  await loadStudents();
});

supabase.auth.onAuthStateChange(async (_event, session) => {
  toggleUI(session);
  if (session?.user) {
    await loadCourses();
    await loadStudents();
  }
});

const { data } = await supabase.auth.getSession();
toggleUI(data.session);
if (data.session?.user) {
  await loadCourses();
  await loadStudents();
}