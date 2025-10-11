// Constants
const Constants = {
  OFFERINGS_DETAILS_KEY: "OfferingDetails",
}

// Global variables
let currentData = {}
let currentPage = 1
const itemsPerPage = 1 // One family per page
let filteredFamilies = []
let allFamilies = []
let currentCaptcha = {}
let pendingAction = null

// Initialize the options page
document.addEventListener("DOMContentLoaded", () => {
  loadConfiguration()
  loadData()
  setupEventListeners()
})

// Setup event listeners
function setupEventListeners() {
  // Configuration
  document.getElementById("save-config").addEventListener("click", saveConfiguration)

  // Data management
  document.getElementById("import-btn").addEventListener("click", () => {
    document.getElementById("file-input").click()
  })
  document.getElementById("file-input").addEventListener("change", handleFileImport)
  document.getElementById("download-btn").addEventListener("click", downloadData)
  document.getElementById("search-reset").addEventListener("click", resetSearch)
  document.getElementById("search-input").addEventListener("input", performSearch)

  // Pagination
  document.getElementById("prev-page").addEventListener("click", () => changePage(-1))
  document.getElementById("next-page").addEventListener("click", () => changePage(1))

  // Modal event listeners
  setupModalEventListeners()
}

function setupModalEventListeners() {
  // Member modal
  document.getElementById("close-member-modal").addEventListener("click", () => {
    document.getElementById("member-modal").style.display = "none"
  })
  document.getElementById("cancel-member").addEventListener("click", () => {
    document.getElementById("member-modal").style.display = "none"
  })
  document.getElementById("member-form").addEventListener("submit", (e) => {
    e.preventDefault()
    confirmAction("Are you sure you want to save these member changes?", () => {
      saveMemberChanges(e)
    })
  })

  // Family modal
  document.getElementById("close-family-modal").addEventListener("click", () => {
    document.getElementById("family-modal").style.display = "none"
  })
  document.getElementById("cancel-family").addEventListener("click", () => {
    document.getElementById("family-modal").style.display = "none"
  })
  document.getElementById("family-form").addEventListener("submit", (e) => {
    e.preventDefault()
    confirmAction("Are you sure you want to save these family changes?", () => {
      saveFamilyChanges(e)
    })
  })

  // Captcha modal event listeners
  document.getElementById("close-captcha-modal").addEventListener("click", () => {
    document.getElementById("captcha-modal").style.display = "none"
  })
  document.getElementById("cancel-captcha").addEventListener("click", () => {
    document.getElementById("captcha-modal").style.display = "none"
  })
  document.getElementById("verify-captcha").addEventListener("click", verifyCaptcha)

  // Confirmation modal
  document.getElementById("close-confirm-modal").addEventListener("click", () => {
    document.getElementById("confirm-modal").style.display = "none"
  })
  document.getElementById("cancel-confirm").addEventListener("click", () => {
    document.getElementById("confirm-modal").style.display = "none"
  })

  // Merge modal
  document.getElementById("close-merge-modal").addEventListener("click", () => {
    document.getElementById("merge-modal").style.display = "none"
  })
  document.getElementById("cancel-merge").addEventListener("click", () => {
    document.getElementById("merge-modal").style.display = "none"
  })
  document.getElementById("apply-merge").addEventListener("click", applyMergeChanges)

  // Close modals when clicking outside
  window.addEventListener("click", (e) => {
    if (e.target.classList.contains("modal")) {
      e.target.style.display = "none"
    }
  })
}

function resetSearch() {
  document.getElementById("search-input").value = ""
  filteredFamilies = [...allFamilies]
  currentPage = 1
  renderFamilies()
  updatePagination()
}

function generateCaptcha() {
  const num1 = Math.floor(Math.random() * 20) + 1
  const num2 = Math.floor(Math.random() * 20) + 1
  const operators = ["+", "-", "*"]
  const operator = operators[Math.floor(Math.random() * operators.length)]

  let answer
  switch (operator) {
    case "+":
      answer = num1 + num2
      break
    case "-":
      answer = num1 - num2
      break
    case "*":
      answer = num1 * num2
      break
  }

  currentCaptcha = {
    question: `${num1} ${operator} ${num2}`,
    answer: answer,
  }

  document.getElementById("captcha-question").textContent = currentCaptcha.question
  document.getElementById("captcha-answer").value = ""
}

function showCaptcha(action) {
  pendingAction = action
  generateCaptcha()
  document.getElementById("captcha-modal").style.display = "block"
}

function verifyCaptcha() {
  const userAnswer = Number.parseInt(document.getElementById("captcha-answer").value.trim())

  if (userAnswer === currentCaptcha.answer) {
    document.getElementById("captcha-modal").style.display = "none"
    if (pendingAction) {
      pendingAction()
      pendingAction = null
    }
  } else {
    showToast("Incorrect answer. Please try again.", "error")
    generateCaptcha()
  }
}

// Configuration functions
function loadConfiguration() {
  const data = JSON.parse(localStorage.getItem(Constants.OFFERINGS_DETAILS_KEY) || "{}")
  const config = (data && data.config) ? data.config : {}
  currentData = data || { config: {}, data: {} }

  document.getElementById("pg-select").value = config.pg || "billdesk"
  document.getElementById("auto-download").value = config.auto_receipt_download ? "true" : "false"
  document.getElementById("auto-sent").value = config.auto_receipt_sent ? "true" : "false"
  document.getElementById("auto-accept").value = config.auto_accept ? "true" : "false"
}

function saveConfiguration() {
  const config = {
    pg: document.getElementById("pg-select").value,
    auto_accept: document.getElementById("auto-accept").value === "true",
    auto_receipt_download: document.getElementById("auto-download").value === "true",
    auto_receipt_sent: document.getElementById("auto-sent").value === "true",  
  }

  // Update currentData.config so it gets included in downloads
  if (!currentData.config) {
    currentData.config = {}
  }
  currentData.config = config
  saveDataToStorage() // Also save to main data storage
  showToast("Configuration saved successfully!", "success")
}

// Data loading and management
function loadData() {
  const stored = localStorage.getItem(Constants.OFFERINGS_DETAILS_KEY)
  if (stored) {
    try {
      currentData = JSON.parse(stored)
    } catch {
      currentData = { config: {}, data: {} }
    }
  } else {
    currentData = { config: {}, data: {} }
  }

  // Load UI config settings from currentData.config
  const config = currentData.config || {}
  document.getElementById("pg-select").value = config.pg || "billdesk"
  document.getElementById("auto-download").value = config.auto_receipt_download ? "true" : "false"
  document.getElementById("auto-sent").value = config.auto_receipt_sent ? "true" : "false"
  document.getElementById("auto-accept").value = config.auto_accept ? "true" : "false"

  updateDataDisplay()
}

function updateDataDisplay() {
  allFamilies = Object.keys(currentData.data || {})
  filteredFamilies = [...allFamilies]
  currentPage = 1
  renderFamilies()
  updatePagination()
}

function renderFamilies() {
  const container = document.getElementById("data-container")

  if (filteredFamilies.length === 0) {
    container.innerHTML = `
            <div class="empty-state">
                <h3>No data available</h3>
                <p>Import a JSON file to get started</p>
            </div>
        `
    return
  }

  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const currentFamilies = filteredFamilies.slice(startIndex, endIndex)

  container.innerHTML = currentFamilies
    .map((familyCode) => {
      const family = currentData.data[familyCode]
      return createFamilyCard(familyCode, family)
    })
    .join("")

  // Add event listeners for action buttons
  addActionEventListeners()
}

function createFamilyCard(familyCode, family) {
  const members = family.offerings || {}
  const memberRows = Object.keys(members)
    .map((memberCode) => {
      const member = members[memberCode]
      return `
            <tr>
                <td>${memberCode}</td>
                <td>${member.NAME || ""}</td>
                <td>${member.SWAST || ""}</td>
                <td>${member.ISTAV || ""}</td>
                <td>${member.ACHAR || ""}</td>
                <td>${member.DAKSH || ""}</td>
                <td>${member.SANGA || ""}</td>
                <td>${member.RITWI || ""}</td>
                <td>${member.PRONA || ""}</td>
                <td>${member.ANAND || ""}</td>
                <td>${member.SRIMN || ""}</td>
                <td class="member-actions">
                    <button class="btn btn-small btn-secondary edit-member" data-family="${familyCode}" data-member="${memberCode}">✏️</button>
                    <button class="btn btn-small btn-danger delete-member" data-family="${familyCode}" data-member="${memberCode}">🗑️</button>
                </td>
            </tr>
        `
    })
    .join("")

  return `
        <div class="family-card">
            <div class="family-header">
                <div class="family-info">
                    <h3>Family Code: ${familyCode}</h3>
                    <p>Contact: ${family.contactno || "N/A"} | WhatsApp: ${family.wpno || "N/A"} | Password: ${family.pswd || "N/A"}</p>
                </div>
                <div class="family-actions">
                    <button class="btn btn-small btn-secondary edit-family" data-family="${familyCode}">✏️ Edit</button>
                    <button class="btn btn-small btn-danger delete-family" data-family="${familyCode}">🗑️ Delete</button>
                </div>
            </div>
            <table class="members-table">
                <thead>
                    <tr>
                        <th>Member Code</th>
                        <th>Name</th>
                        <th>SWAST</th>
                        <th>ISTAV</th>
                        <th>ACHAR</th>
                        <th>DAKSH</th>
                        <th>SANGA</th>
                        <th>RITWI</th>
                        <th>PRONA</th>
                        <th>ANAND</th>
                        <th>SRIMN</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${memberRows}
                </tbody>
            </table>
        </div>
    `
}

function addActionEventListeners() {
  // Edit member buttons
  document.querySelectorAll(".edit-member").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const familyCode = e.target.dataset.family
      const memberCode = e.target.dataset.member
      openMemberEditModal(familyCode, memberCode)
    })
  })

  // Delete member buttons
  document.querySelectorAll(".delete-member").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const familyCode = e.target.dataset.family
      const memberCode = e.target.dataset.member
      const memberName = currentData.data[familyCode].offerings[memberCode].NAME
      showCaptcha(() => {
        confirmAction(`Are you sure you want to delete member "${memberName}" (${memberCode})?`, () => {
          deleteMember(familyCode, memberCode)
        })
      })
    })
  })

  // Edit family buttons
  document.querySelectorAll(".edit-family").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const familyCode = e.target.dataset.family
      openFamilyEditModal(familyCode)
    })
  })

  // Delete family buttons
  document.querySelectorAll(".delete-family").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const familyCode = e.target.dataset.family
      showCaptcha(() => {
        confirmAction(`Are you sure you want to delete family "${familyCode}" and all its members?`, () => {
          deleteFamily(familyCode)
        })
      })
    })
  })
}

// Modal functions
function openMemberEditModal(familyCode, memberCode) {
  const member = currentData.data[familyCode].offerings[memberCode]

  document.getElementById("member-family-code").value = familyCode
  document.getElementById("member-code").value = memberCode
  document.getElementById("member-name").value = member.NAME || ""
  document.getElementById("member-swast").value = member.SWAST || ""
  document.getElementById("member-istav").value = member.ISTAV || ""
  document.getElementById("member-achar").value = member.ACHAR || ""
  document.getElementById("member-daksh").value = member.DAKSH || ""
  document.getElementById("member-sanga").value = member.SANGA || ""
  document.getElementById("member-ritwi").value = member.RITWI || ""
  document.getElementById("member-prona").value = member.PRONA || ""
  document.getElementById("member-anand").value = member.ANAND || ""
  document.getElementById("member-srimn").value = member.SRIMN || ""

  document.getElementById("member-modal").style.display = "block"
}

function openFamilyEditModal(familyCode) {
  const family = currentData.data[familyCode]

  document.getElementById("family-code").value = familyCode
  document.getElementById("family-password").value = family.pswd || ""
  document.getElementById("family-contact").value = family.contactno || ""
  document.getElementById("family-whatsapp").value = family.wpno || ""

  document.getElementById("family-modal").style.display = "block"
}

function saveMemberChanges(e) {
  const familyCode = document.getElementById("member-family-code").value
  const memberCode = document.getElementById("member-code").value

  const updatedMember = {
    NAME: document.getElementById("member-name").value,
    SWAST: Number.parseFloat(document.getElementById("member-swast").value) || undefined,
    ISTAV: Number.parseFloat(document.getElementById("member-istav").value) || undefined,
    ACHAR: Number.parseFloat(document.getElementById("member-achar").value) || undefined,
    DAKSH: Number.parseFloat(document.getElementById("member-daksh").value) || undefined,
    SANGA: Number.parseFloat(document.getElementById("member-sanga").value) || undefined,
    RITWI: Number.parseFloat(document.getElementById("member-ritwi").value) || undefined,
    PRONA: Number.parseFloat(document.getElementById("member-prona").value) || undefined,
    ANAND: Number.parseFloat(document.getElementById("member-anand").value) || undefined,
    SRIMN: Number.parseFloat(document.getElementById("member-srimn").value) || undefined,
  }

  // Remove undefined values
  Object.keys(updatedMember).forEach((key) => {
    if (updatedMember[key] === undefined) {
      delete updatedMember[key]
    }
  })

  currentData.data[familyCode].offerings[memberCode] = updatedMember
  saveDataToStorage()
  updateDataDisplay()

  document.getElementById("member-modal").style.display = "none"
  showToast("Member updated successfully!", "success")
}

function saveFamilyChanges(e) {
  const familyCode = document.getElementById("family-code").value

  currentData.data[familyCode].pswd = document.getElementById("family-password").value
  currentData.data[familyCode].contactno = document.getElementById("family-contact").value
  currentData.data[familyCode].wpno = document.getElementById("family-whatsapp").value

  saveDataToStorage()
  updateDataDisplay()

  document.getElementById("family-modal").style.display = "none"
  showToast("Family details updated successfully!", "success")
}

function deleteMember(familyCode, memberCode) {
  delete currentData.data[familyCode].offerings[memberCode]

  // If no members left, delete the family
  if (Object.keys(currentData.data[familyCode].offerings).length === 0) {
    delete currentData.data[familyCode]
  }

  saveDataToStorage()
  updateDataDisplay()
  showToast("Member deleted successfully!", "success")
}

function deleteFamily(familyCode) {
  delete currentData.data[familyCode]
  saveDataToStorage()
  updateDataDisplay()
  showToast("Family deleted successfully!", "success")
}

// File import/export functions
function handleFileImport(e) {
  const file = e.target.files[0]
  if (!file) return

  showCaptcha(() => {
    const reader = new FileReader()
    reader.onload = (event) => {
      try {
        const importedData = JSON.parse(event.target.result)
        mergeImportedData(importedData)
      } catch (error) {
        showToast("Error parsing JSON file: " + error.message, "error")
      }
    }
    reader.readAsText(file)
  })
}

function mergeImportedData(importedData) {
  if (!importedData.data) {
    showToast('Invalid JSON structure. Missing "data" property.', "error")
    return
  }

  const existingFamilies = Object.keys(currentData.data || {})
  const importedFamilies = Object.keys(importedData.data)
  const conflicts = importedFamilies.filter((fc) => existingFamilies.includes(fc))

  if (conflicts.length > 0) {
    showMergeConflictModal(importedData, conflicts)
  } else {
    // No conflicts, merge directly
    currentData = {
      config: { ...currentData.config, ...importedData.config },
      data: { ...currentData.data, ...importedData.data },
    }
    saveDataToStorage()
    updateDataDisplay()
    showToast("Data imported successfully!", "success")
  }
}

function showMergeConflictModal(importedData, conflicts) {
  const conflictsContainer = document.getElementById("merge-conflicts")

  conflictsContainer.innerHTML = conflicts
    .map((familyCode) => {
      const existing = currentData.data[familyCode]
      const imported = importedData.data[familyCode]

      return `
            <div class="conflict-item">
                <div class="conflict-header">Family Code: ${familyCode}</div>
                <div class="conflict-options">
                    <div class="conflict-option" data-choice="existing" data-family="${familyCode}">
                        <h4>Keep Existing Data</h4>
                        <div class="family-details">
                            <p><strong>Password:</strong> ${existing.pswd || "N/A"}</p>
                            <p><strong>Contact:</strong> ${existing.contactno || "N/A"}</p>
                            <p><strong>WhatsApp:</strong> ${existing.wpno || "N/A"}</p>
                        </div>
                        <div class="members-summary">
                            <strong>Members (${Object.keys(existing.offerings || {}).length}):</strong>
                            <div class="members-list">
                                ${Object.entries(existing.offerings || {})
                                  .map(
                                    ([code, member]) =>
                                      `<div class="member-item">
                                    <strong>${code}:</strong> ${member.NAME || "N/A"} 
                                    (SWAST: ${member.SWAST || 0}, ISTAV: ${member.ISTAV || 0}, 
                                    ACHAR: ${member.ACHAR || 0}, DAKSH: ${member.DAKSH || 0}, 
                                    SANGA: ${member.SANGA || 0}, RITWI: ${member.RITWI || 0}, 
                                    PRONA: ${member.PRONA || 0}, ANAND: ${member.ANAND || 0}, 
                                    SRIMN: ${member.SRIMN || 0})
                                  </div>`,
                                  )
                                  .join("")}
                            </div>
                        </div>
                    </div>
                    <div class="conflict-option selected" data-choice="imported" data-family="${familyCode}">
                        <h4>Use Imported Data</h4>
                        <div class="family-details">
                            <p><strong>Password:</strong> ${imported.pswd || "N/A"}</p>
                            <p><strong>Contact:</strong> ${imported.contactno || "N/A"}</p>
                            <p><strong>WhatsApp:</strong> ${imported.wpno || "N/A"}</p>
                        </div>
                        <div class="members-summary">
                            <strong>Members (${Object.keys(imported.offerings || {}).length}):</strong>
                            <div class="members-list">
                                ${Object.entries(imported.offerings || {})
                                  .map(
                                    ([code, member]) =>
                                      `<div class="member-item">
                                    <strong>${code}:</strong> ${member.NAME || "N/A"} 
                                    (SWAST: ${member.SWAST || 0}, ISTAV: ${member.ISTAV || 0}, 
                                    ACHAR: ${member.ACHAR || 0}, DAKSH: ${member.DAKSH || 0}, 
                                    SANGA: ${member.SANGA || 0}, RITWI: ${member.RITWI || 0}, 
                                    PRONA: ${member.PRONA || 0}, ANAND: ${member.ANAND || 0}, 
                                    SRIMN: ${member.SRIMN || 0})
                                  </div>`,
                                  )
                                  .join("")}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `
    })
    .join("")

  // Add click handlers for conflict options
  document.querySelectorAll(".conflict-option").forEach((option) => {
    option.addEventListener("click", function () {
      const familyCode = this.dataset.family
      document.querySelectorAll(`[data-family="${familyCode}"]`).forEach((opt) => {
        opt.classList.remove("selected")
      })
      this.classList.add("selected")
    })
  })

  // Store imported data for later use
  window.pendingImportData = importedData
  document.getElementById("merge-modal").style.display = "block"
}

function applyMergeChanges() {
  const importedData = window.pendingImportData
  const mergedData = {
    config: { ...currentData.config, ...importedData.config },
    data: { ...currentData.data },
  }

  // Apply user choices for conflicts
  document.querySelectorAll(".conflict-item").forEach((item) => {
    const familyCode = item.querySelector(".conflict-option").dataset.family
    const selectedOption = item.querySelector(".conflict-option.selected")
    const choice = selectedOption.dataset.choice

    if (choice === "imported") {
      mergedData.data[familyCode] = importedData.data[familyCode]
    }
    // If 'existing' is selected, we keep the current data (no action needed)
  })

  // Add non-conflicting families
  Object.keys(importedData.data).forEach((familyCode) => {
    if (!currentData.data[familyCode]) {
      mergedData.data[familyCode] = importedData.data[familyCode]
    }
  })

  currentData = mergedData
  saveDataToStorage()
  updateDataDisplay()

  document.getElementById("merge-modal").style.display = "none"
  showToast("Data merged successfully!", "success")

  delete window.pendingImportData
}

function downloadData() {
  const dataStr = JSON.stringify(currentData, null, 2)
  const dataBlob = new Blob([dataStr], { type: "application/json" })
  const url = URL.createObjectURL(dataBlob)

  const link = document.createElement("a")
  link.href = url
  link.download = `sdo_helper_data_${new Date().toLocaleString('sv-SE').replace(/[-: ]/g,'')}.json`;
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)

  URL.revokeObjectURL(url)
  showToast("Data downloaded successfully!", "success")
}

// Search and pagination
function performSearch() {
  const searchTerm = document.getElementById("search-input").value.toLowerCase().trim()

  if (!searchTerm) {
    filteredFamilies = [...allFamilies]
  } else {
    filteredFamilies = allFamilies.filter((familyCode) => {
      const family = currentData.data[familyCode]

      // Search in family code
      if (familyCode.toLowerCase().includes(searchTerm)) {
        return true
      }

      // Search in member names
      const members = family.offerings || {}
      return Object.values(members).some((member) => member.NAME && member.NAME.toLowerCase().includes(searchTerm))
    })
  }

  currentPage = 1
  renderFamilies()
  updatePagination()
}

function changePage(direction) {
  const totalPages = Math.ceil(filteredFamilies.length / itemsPerPage)
  const newPage = currentPage + direction

  if (newPage >= 1 && newPage <= totalPages) {
    currentPage = newPage
    renderFamilies()
    updatePagination()
  }
}

function updatePagination() {
  const totalPages = Math.ceil(filteredFamilies.length / itemsPerPage)

  document.getElementById("page-info").textContent = `Page ${currentPage} of ${totalPages}`
  document.getElementById("prev-page").disabled = currentPage === 1
  document.getElementById("next-page").disabled = currentPage === totalPages || totalPages === 0
}

// Utility functions
function saveDataToStorage() {
  localStorage.setItem(Constants.OFFERINGS_DETAILS_KEY, JSON.stringify(currentData))
  browser.runtime.reload();
}

function confirmAction(message, callback) {
  document.getElementById("confirm-message").textContent = message
  document.getElementById("confirm-action").onclick = () => {
    callback()
    document.getElementById("confirm-modal").style.display = "none"
  }
  document.getElementById("confirm-modal").style.display = "block"
}

function showToast(message, type) {
  // Remove existing toasts
  document.querySelectorAll(".toast").forEach((toast) => toast.remove())

  const toast = document.createElement("div")
  toast.className = `toast ${type}`
  toast.textContent = message

  document.body.appendChild(toast)

  // Auto-remove after 3 seconds
  setTimeout(() => {
    toast.remove()
  }, 3000)
}

function showMessage(message, type) {
  showToast(message, type)
}
