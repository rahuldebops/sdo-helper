// Global in-memory cache for family data
let cachedFamilyOfferingsData = null;
let cachedFamilyCredentials = null;


// Function to load data from localStorage to cache (Promise-based)
function loadFamilyOfferingsData() {
    return new Promise((resolve, reject) => {
        try {
            if (cachedFamilyOfferingsData === null) {
                const data = localStorage.getItem(Constants.OFFERINGS_DETAILS_KEY);
                cachedFamilyOfferingsData = data ? JSON.parse(data) : {};
            }
            resolve(cachedFamilyOfferingsData);
        } catch (error) {
            reject(error);
        }
    });
}


// Listen for messages from the content script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'GET_ALL_FAMILY_LOGIN_CREDENTIALS') {

        // Load data asynchronously
        loadFamilyOfferingsData()
            .then(familyData => {
                const optionsList = [];
                for (const familyCode in familyData) {
                    const family = familyData[familyCode];
                    const password = family.pswd || "";

                    for (const memberCode in family.offerings) {
                        const member = family.offerings[memberCode];
                        // const option = document.createElement("option");
                        // option.text = `${familyCode} - ${member.NAME}`;
                        // option.value = password;
                        // option.dataset.familyCode = familyCode;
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
                console.error('Error loading family data:', error);
                sendResponse(null);
            });

        return true; // Return true to indicate async response
    }
    else if (message.type === 'GET_FAMILY_OFFERINGS') {
        const familyCode = message.familyCode;

        // Load data asynchronously
        loadFamilyOfferingsData()
            .then(familyData => {             
                const familyDetails = familyData[familyCode];
                sendResponse(familyDetails);
            })
            .catch(error => {
                console.error('Error loading family data:', error);
                sendResponse(null);
            });

        return true; // Return true to indicate async response
    }
    else if (message.type === 'UPDATE_FAMILY_OFFERINGS') {
        const { familyCode, family_data } = message;
    
        // Load data and update offerings asynchronously
        loadFamilyOfferingsData()
            .then(() => {
                cachedFamilyOfferingsData[familyCode] = family_data;
                localStorage.setItem(Constants.OFFERINGS_DETAILS_KEY, JSON.stringify(cachedFamilyOfferingsData));
            })
            .then(() => sendResponse({ success: true }))
            .catch(error => {
                console.error('Error updating family data:', error);
                sendResponse({ success: false });
            });
    
        return true; // Return true to indicate async response
    }
});
