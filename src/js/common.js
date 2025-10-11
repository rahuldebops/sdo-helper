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

  async function GetAppConfig() {
    return new Promise((resolve, reject) => {
        chrome.runtime.sendMessage({ type: 'GET_APP_CONFIG'}, (response) => {
            if(!response){
                ShowAlert(`APP CONFIG NOT FOUND`, 'danger')
                resolve(null)
            }
            resolve(response);
        });
    });
}