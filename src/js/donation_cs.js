

window.addEventListener('load', async () => {  
    
    var EXISTING_FAMILY_DATA = null;
    var NEW_FAMILY_DATA  = null;
    var FAMILY_CODE = null;
    var NAME = null;
    var LOGGEDIN_DATA = null
    var CONFIG = null;
    
    CONFIG = await GetAppConfig();
    if(CONFIG){
        if (CONFIG.pg === PaymentGateway.NTTDATA) {
        document.getElementById(Selector.nttdata_radio_btn).checked = true;
        } else if (CONFIG.pg === PaymentGateway.BILLDESK) {
            document.getElementById(Selector.billdesk_radio_btn).checked = true;
        }
        if(CONFIG.auto_accept){
            // Check : I accept all the terms and condition
            document.getElementById(Selector.accept_chk_box).checked = true;
        }
    }  
     
    NAME = document.querySelector(Selector.user_name).textContent; // Get user name

    document.querySelector('#transform').insertAdjacentHTML('beforeend', '<input type="button" id="captureButton" value="Save Data" class="btn btn-info">');

    // UPDATING USER CREDENTIALS
    LOGGEDIN_DATA = JSON.parse(sessionStorage.getItem(Constants.OFFERINGS_DETAILS_KEY));    
    FAMILY_CODE = document.querySelector(Selector.donation_page_fc).value



    // RETRIEVING EXISTING FAMILY OFFERINGS     
    if(FAMILY_CODE){
        EXISTING_FAMILY_DATA = await GetFamilyData(FAMILY_CODE)
        if(EXISTING_FAMILY_DATA){
            ShowAlert(`DATA FOUND OF FAMILY CODE : ${FAMILY_CODE}`, 'success');
            FillOfferingFields(EXISTING_FAMILY_DATA.offerings)
        }
    }
    document.querySelector("#captureButton").addEventListener('click', async () => {        
    // document.querySelector(Selector.donation_form).addEventListener('submit', async () => {
        
        await SavePhilanthropyDatum(FAMILY_CODE, LOGGEDIN_DATA, EXISTING_FAMILY_DATA)
    });
});

async function SavePhilanthropyDatum(fc, loggedin_data, existing_family_data, ) {
    var capturedData = CaptureOfferingsDetails()

    // RETURN IF UPDATE
    if (Object.keys(capturedData).length === 0) return; 

    ShowAlert(`SAVING DATA OF FAMILY CODE : ${fc}`, 'danger')

    NEW_FAMILY_DATA = {
        offerings : capturedData || null,
        fc: fc
    };

    if(loggedin_data && loggedin_data.fc === fc){
        NEW_FAMILY_DATA.pswd = loggedin_data?.pswd ?? ""
    }else if(existing_family_data){
        NEW_FAMILY_DATA.pswd = existing_family_data?.pswd ?? ""
    }

    // IF NOTHING TO UPDATE
    if(existing_family_data && (CompareFamilyDetails(existing_family_data, NEW_FAMILY_DATA) == true)) return;

    //ADD OR UPDATE
    await UpdateFamilyData(fc, NEW_FAMILY_DATA)
}


// COMMUNICATING WITH BACKGROUND SCRIPTS : ABOUT FAMILY OFFERINGS
async function GetFamilyData(fc) {
    return new Promise((resolve, reject) => {
        chrome.runtime.sendMessage({ type: 'GET_FAMILY_OFFERINGS', familyCode: fc }, (response) => {
            if(!response){
                ShowAlert(`NO DATA FOUND OF FAMILY CODE : ${fc}`, 'danger')
                resolve(null)
            }
            resolve(response);
        });
    });
}


async function UpdateFamilyData(familyCode, family_data) { 
    return new Promise((resolve) => {        
        chrome.runtime.sendMessage({ 
            type: 'UPDATE_FAMILY_OFFERINGS', 
            familyCode: familyCode, 
            family_data: family_data 
        }, (response) => {
            resolve(response.success);
        });
    });
}



// HELPER FUNCTIONS
function CaptureOfferingsDetails() {
    var table = document.querySelector('#example > tbody');
    var data = {};

    for (var i = 0, row; row = table.rows[i]; i++) {
        // Initialize an object to store the data for this Member Code
        var rowData = {
            "NAME": row.cells[0].getElementsByTagName('strong')[0].innerHTML
        };
        var isAllFieldZero = true
        for (var j = 1; j < 10; j++) {
            let field = row.cells[j].getElementsByTagName('input')[0];
            if (field && field.hasAttribute("placeholder")) {
                let amount = parseFloat(document.getElementById(field.id)?.value.trim()) || 0
                if(amount != 0){
                    rowData[field.placeholder] = amount;
                    isAllFieldZero = false;
                }
                
            }
        }
        if(!isAllFieldZero) data[row.cells[0].getElementsByTagName('small')[0].innerHTML] = rowData;
        
    }
    return data;
}

function FillOfferingFields(OFFERINGS_DETAILS_OBJ){
    if(OFFERINGS_DETAILS_OBJ === null) return;

    var table = document.querySelector('#example > tbody');
    for (var i = 0, row; row = table.rows[i]; i++) {
        var row_obj = OFFERINGS_DETAILS_OBJ[row.cells[0].getElementsByTagName('small')[0].innerHTML]    
        if (!row_obj) continue;  
        for (var j = 1; j < 10; j++) {
            var field = row.cells[j].getElementsByTagName('input')[0];
            if (field && field.hasAttribute("placeholder")) {
                document.getElementById(field.id).value = parseFloat(row_obj[field.placeholder]) || 0;
            }
        }
    }
    field.dispatchEvent(new InputEvent('keydown', { bubbles: true }));
    field.dispatchEvent(new InputEvent('keyup', { bubbles: true }));
    field.dispatchEvent(new InputEvent('blur', { bubbles: true }));

    
}

function CompareFamilyDetails(familyA, familyB) {
    const offeringsA = familyA.offerings || {};
    const offeringsB = familyB.offerings || {};

    // Compare passwords
    if (familyA.pswd !== familyB.pswd) return false;

    // Helper function to normalize member details by handling missing fields
    function normalizeMemberDetails(memberDetails) {
        const normalized = { NAME: memberDetails.NAME || "" };
        Constants.FIELDS.forEach(field => {
            normalized[field] = memberDetails[field] || 0;
        });
        return normalized;
    }

    // Get all member codes from both families
    const allMemberCodes = new Set([...Object.keys(offeringsA), ...Object.keys(offeringsB)]);

    // Compare each member's details
    for (let memberCode of allMemberCodes) {
        const memberA = offeringsA[memberCode] || {};
        const memberB = offeringsB[memberCode] || {};

        const normalizedA = normalizeMemberDetails(memberA);
        const normalizedB = normalizeMemberDetails(memberB);

        // Compare each field, including NAME
        for (let field of Object.keys(normalizedA)) {
            if (normalizedA[field] !== normalizedB[field]) {
                return false; // If any field is different, return false
            }
        }
    }

    return true; // Return true if everything matches
}

function ShowAlert(message, type = 'info') {
    const alert = document.createElement('div');
    alert.className = `alert alert-${type}`;
    alert.role = 'alert';
    alert.style.position = 'fixed';
    alert.style.top = '10px'; 
    alert.style.right = '10px';
    alert.style.zIndex = '9999';
    alert.textContent  = `${message}`;
  
    // Prepend alert to the container
    document.body.prepend(alert);
  
    // Optionally, remove the alert after a few seconds
    setTimeout(() => alert.remove(), 5000);
  }
  
  