(async function init() {
  // Ensure DOM is fully ready
  if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", run);
  } else {
      await run();
  }

  async function run() {
      // Step 1: Clear session
      sessionStorage.removeItem(Constants.OFFERINGS_DETAILS_KEY);

      // Step 2: Bind login form submit
      const loginForm = document.querySelector(Selector.login_form);
      if (loginForm) {
          loginForm.addEventListener("submit", function(event) {
              const formData = new FormData(this);
              sessionStorage.setItem(
                  Constants.OFFERINGS_DETAILS_KEY,
                  JSON.stringify({
                      fc: formData.get(Selector.fc),
                      pswd: formData.get(Selector.pswd)
                  })
              );
          });
      } else {
          console.warn("Login form not found:", Selector.login_form);
      }

      // Step 3: Set up dropdown
      await SetDropdown();
  }
})();

async function SetDropdown() {
    // Fetch the list of options
    const options = await GetFamilyCredentials();

    if (!options || options.length === 0) {
      console.warn("Dropdown options are empty. Skipping render.");
      return;
    }

    // Create a container for the searchable dropdown
    const container = document.createElement("div");
    container.className = "form-group";
    container.style.position = "relative";

    // Create the input box for searching
    const searchInput = document.createElement("input");
    searchInput.type = "text";
    searchInput.className = "form-control search-input";
    searchInput.placeholder = "Search Family Code...";

    // Create the dropdown
    const dropdown = document.createElement("select");
    dropdown.className = "form-control dropdown-list";
    dropdown.size = 3; // Show a few options for better usability

    // Populate dropdown with options
    /* const populateDropdown = (filter = "") => {
      dropdown.innerHTML = ""; // Clear existing options
      options
        .filter(optionData => optionData.displayText.toLowerCase().includes(filter.toLowerCase()))
        .forEach(optionData => {
          const option = document.createElement("option");
          option.text = optionData.displayText;
          option.value = optionData.password;
          option.dataset.familyCode = optionData.familyCode;
          dropdown.appendChild(option);
        });
    }; */
    const populateDropdown = (filter = "") => {
      dropdown.innerHTML = "";
      const f = filter.trim().toLowerCase();
    
      options
        .filter(o => (o.displayText || "").toLowerCase().includes(f))
        .forEach(o => {
          const option = new Option(o.displayText, o.password);
          option.dataset.familyCode = o.familyCode;
          dropdown.appendChild(option);
        });
    };
    

    populateDropdown(); // Populate initially with all options

    // Filter options on input change
    searchInput.addEventListener("input", () => populateDropdown(searchInput.value));

    // Add input and dropdown to the container
    container.appendChild(searchInput);
    container.appendChild(dropdown);

    // Inject container into the target div
    const targetDiv = document.querySelector("div.form-group:nth-child(2)");
    if (targetDiv) {
      targetDiv.prepend(container);
    }

    // Handle dropdown selection
    dropdown.addEventListener("change", function () {
        const selectedOption = dropdown.options[dropdown.selectedIndex];

        const familyCode = selectedOption.dataset.familyCode;
        const password = selectedOption.value;        
        const memKeyInput = document.querySelector("#txt_mem_key");
        const passwordInput = document.querySelector("#pwd_mem_passwd");        
        memKeyInput.value = familyCode;
        passwordInput.value = password || "";
        
    });
  }

// Save login info on login 
async function GetFamilyCredentials() {
    return new Promise((resolve, reject) => {
        chrome.runtime.sendMessage({ type: 'GET_ALL_FAMILY_LOGIN_CREDENTIALS'}, (response) => {
            if(!response){
                ShowAlert(`NO DATA FOUND`, 'danger')
                resolve(null)
            }
            resolve(response);
        });
    });
}




