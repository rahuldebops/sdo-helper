// Global in-memory cache for family data
let appData = null;


// Function to load data from localStorage to cache (Promise-based)
function loadAppData() {
    return new Promise((resolve, reject) => {
        try {
            if (appData === null) {
                const data = localStorage.getItem(Constants.OFFERINGS_DETAILS_KEY);
                appData = data ? JSON.parse(data) : {};
            }
            resolve(appData);
        } catch (error) {
            reject(error);
        }
    });
}


// Listen for messages from the content script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'GET_ALL_FAMILY_LOGIN_CREDENTIALS') {

        // Load data asynchronously
        loadAppData()
            .then(data => {
                var familyData = data.data;
                const optionsList = [];
                for (const familyCode in familyData) {
                    const family = familyData[familyCode];
                    const password = family.pswd || "";

                    for (const memberCode in family.offerings) {
                        const member = family.offerings[memberCode];
                        optionsList.push({
                            displayText: `${familyCode} - ${member.NAME}`,
                            password: password,
                            familyCode: familyCode,
                        });
                    }
                }
                sendResponse(optionsList);

            })
            .catch(error => {
                console.error('Error loading family login credentials data:', error);
                sendResponse(null);
            });

        return true; // Return true to indicate async response
    }
    else if (message.type === 'GET_FAMILY_OFFERINGS') {
        const familyCode = message.familyCode;

        // Load data asynchronously
        loadAppData()
            .then(data => {             
                const familyDetails = data.data[familyCode];
                sendResponse(familyDetails);
            })
            .catch(error => {
                console.error('Error loading family offerings data:', error);
                sendResponse(null);
            });

        return true; // Return true to indicate async response
    }
    else if (message.type === 'GET_APP_CONFIG') {

        // Load data asynchronously
        loadAppData()
            .then(data => {
                sendResponse(data.config);
            })
            .catch(error => {
                console.error('Error loading configuration data:', error);
                sendResponse(null);
            });

        return true; // Return true to indicate async response
    }
    else if (message.type === 'UPDATE_FAMILY_OFFERINGS') {
        const { familyCode, family_data } = message;
    
        // Load data and update offerings asynchronously
        loadAppData()
            .then(data => {
                data.data[familyCode] = family_data;
                localStorage.setItem(Constants.OFFERINGS_DETAILS_KEY, JSON.stringify(data));
            })
            .then(() => sendResponse({ success: true }))
            .catch(error => {
                console.error('Error updating family data:', error);
                sendResponse({ success: false });
            });
    
        return true; // Return true to indicate async response
    }
});
