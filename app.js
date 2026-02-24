const form = document.getElementById("signupForm")
const errorSummary = document.getElementById("errorSummary")
const saveNote = document.getElementById("saveNote")
const clearBtn = document.getElementById("clearBtn")
const submissionsList = document.getElementById("submissionsList")

const fields = [
  { id: "fullName", label: "Full name" },
  { id: "email", label: "Email" },
  { id: "phone", label: "Phone" },
  { id: "role", label: "Role" },
  { id: "terms", label: "Terms" }
]

const DRAFT_KEY = "ws5SmartFormsDraft"
const SUBMISSIONS_KEY = "ws5SmartFormsSubmissions"

function getEl(id) {
  return document.getElementById(id)
}

function setFieldError(fieldId, message) {
  const el = getEl(fieldId)
  const err = getEl(fieldId + "Error")
  if (!el || !err) return

  if (message) {
    el.setAttribute("aria-invalid", "true")
    el.setAttribute("aria-describedby", fieldId === "phone" ? "phoneHint " + fieldId + "Error" : fieldId + "Error")
    err.textContent = message
  } else {
    el.setAttribute("aria-invalid", "false")
    el.removeAttribute("aria-describedby")
    err.textContent = ""
  }
}

function clearAllErrors() {
  for (const f of fields) {
    if (f.id !== "terms") setFieldError(f.id, "")
  }
  setFieldError("terms", "")
  errorSummary.hidden = true
  errorSummary.textContent = ""
}

function validatePhone(value) {
  const cleaned = value.replace(/[^\d+]/g, "")
  const hasPlus = cleaned.startsWith("+")
  const onlyDigitsAfterPlus = hasPlus ? /^\+\d{7,15}$/.test(cleaned) : /^\d{7,15}$/.test(cleaned)
  return onlyDigitsAfterPlus
}

function validateForm() {
  clearAllErrors()

  const errors = []

  const fullName = getEl("fullName")
  if (!fullName.value.trim() || fullName.value.trim().length < 2) {
    const msg = "Please enter at least 2 characters"
    setFieldError("fullName", msg)
    errors.push("Full name: " + msg)
  }

  const email = getEl("email")
  if (!email.value.trim()) {
    const msg = "Email is required"
    setFieldError("email", msg)
    errors.push("Email: " + msg)
  } else if (!email.checkValidity()) {
    const msg = "Please enter a valid email"
    setFieldError("email", msg)
    errors.push("Email: " + msg)
  }

  const phone = getEl("phone")
  if (!phone.value.trim()) {
    const msg = "Phone is required"
    setFieldError("phone", msg)
    errors.push("Phone: " + msg)
  } else if (!validatePhone(phone.value.trim())) {
    const msg = "Phone should contain 7 to 15 digits, optional leading plus"
    setFieldError("phone", msg)
    errors.push("Phone: " + msg)
  }

  const role = getEl("role")
  if (!role.value) {
    const msg = "Please choose a role"
    setFieldError("role", msg)
    errors.push("Role: " + msg)
  }

  const terms = getEl("terms")
  if (!terms.checked) {
    const msg = "You must accept the terms"
    setFieldError("terms", msg)
    errors.push("Terms: " + msg)
  }

  if (errors.length > 0) {
    showErrorSummary(errors)
    focusFirstError()
    return false
  }

  return true
}

function showErrorSummary(items) {
  errorSummary.hidden = false
  errorSummary.innerHTML = "<strong>Please fix the following</strong><ul>" + items.map(i => "<li>" + i + "</li>").join("") + "</ul>"
  errorSummary.focus()
}

function focusFirstError() {
  const first = form.querySelector('[aria-invalid="true"]')
  if (first) first.focus()
}

function getDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function saveDraft() {
  const data = {
    fullName: getEl("fullName").value,
    email: getEl("email").value,
    phone: getEl("phone").value,
    role: getEl("role").value,
    terms: getEl("terms").checked
  }

  localStorage.setItem(DRAFT_KEY, JSON.stringify(data))
  saveNote.textContent = "Saved draft"
}

function restoreDraft() {
  const draft = getDraft()
  if (!draft) return

  getEl("fullName").value = draft.fullName || ""
  getEl("email").value = draft.email || ""
  getEl("phone").value = draft.phone || ""
  getEl("role").value = draft.role || ""
  getEl("terms").checked = Boolean(draft.terms)

  saveNote.textContent = "Restored draft"
}

function clearDraft() {
  localStorage.removeItem(DRAFT_KEY)
  saveNote.textContent = "Draft cleared"
}

function getSubmissions() {
  try {
    const raw = localStorage.getItem(SUBMISSIONS_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function addSubmission(entry) {
  const list = getSubmissions()
  list.push(entry)
  localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(list))
}

function renderSubmissions() {
  const list = getSubmissions()
  submissionsList.innerHTML = ""

  if (list.length === 0) {
    const li = document.createElement("li")
    li.textContent = "No submissions yet"
    submissionsList.appendChild(li)
    return
  }

  for (const item of list) {
    const li = document.createElement("li")
    li.textContent = item.fullName + " , " + item.email + " , " + item.phone + " , " + item.role
    submissionsList.appendChild(li)
  }
}

function normalisePhoneOnBlur() {
  const phone = getEl("phone")
  const value = phone.value.trim()
  if (!value) return

  let cleaned = value.replace(/[^\d+]/g, "")

  if (cleaned.startsWith("00")) {
    cleaned = "+" + cleaned.slice(2)
  }

  if (cleaned.startsWith("+")) {
    cleaned = "+" + cleaned.slice(1).replace(/[^\d]/g, "")
  } else {
    cleaned = cleaned.replace(/[^\d]/g, "")
  }

  phone.value = cleaned
  saveDraft()
}

form.addEventListener("input", (e) => {
  if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "SELECT")) {
    saveDraft()
  }
})

getEl("phone").addEventListener("blur", normalisePhoneOnBlur)

clearBtn.addEventListener("click", () => {
  clearDraft()
})

form.addEventListener("submit", async (e) => {
  e.preventDefault()

  const ok = validateForm()
  if (!ok) return

  const entry = {
    fullName: getEl("fullName").value.trim(),
    email: getEl("email").value.trim(),
    phone: getEl("phone").value.trim(),
    role: getEl("role").value,
    createdAt: new Date().toISOString()
  }

  addSubmission(entry)
  renderSubmissions()
  clearDraft()
  form.reset()
  saveNote.textContent = "Submitted successfully"

  try {
    await fetch("https://jsonplaceholder.typicode.com/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entry)
    })
  } catch {
    console.log("Network request failed, local save still worked")
  }
})

restoreDraft()
renderSubmissions()