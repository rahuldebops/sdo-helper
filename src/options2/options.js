let jsonData, currentPage = 1, rowsPerPage = 5;

const renderTable = (data) => {
    const tbody = document.querySelector('#offerings-table tbody');
tbody.innerHTML = '';
const paginatedData = data.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

paginatedData.forEach(([fc, { offerings }]) => {
    let flag = true;

    Object.entries(offerings).forEach(([mc, details]) => {
        // Create row element
        const row = document.createElement('tr');
        row.classList.add('fc-tr');
        row.dataset.fc = fc;
        row.dataset.mc = mc;

        // Add the first column with rowspan
        if (flag) {
            const fcCell = document.createElement('td');
            fcCell.rowSpan = Object.entries(offerings).length;
            fcCell.textContent = fc;
            row.appendChild(fcCell);
            flag = false;
        }

        // Add mc cell
        const mcCell = document.createElement('td');
        mcCell.textContent = mc;
        row.appendChild(mcCell);

        // Add NAME cell
        const nameCell = document.createElement('td');
        nameCell.id = 'name';
        nameCell.textContent = details.NAME || '';
        row.appendChild(nameCell);

        // Add input cells
        ['SWAST', 'ISTAV', 'ACHAR', 'DAKSH', 'SANGA', 'RITWI', 'PRONA', 'ANAND', 'SRIMN'].forEach(k => {
            const inputCell = document.createElement('td');
            const input = document.createElement('input');
            input.type = 'text';
            input.value = details[k] || '';
            input.disabled = true;
            inputCell.appendChild(input);
            row.appendChild(inputCell);
        });

        // Add edit button cell
        const buttonCell = document.createElement('td');
        const editButton = document.createElement('button');
        editButton.classList.add('edit-button');
        editButton.textContent = 'EDIT';
        buttonCell.appendChild(editButton);
        row.appendChild(buttonCell);

        // Append the row to tbody
        tbody.appendChild(row);
    });
    });
};

const updatePagination = (data) => {
    const pageCount = Math.ceil(data.length / rowsPerPage);
    const paginationContainer = document.getElementById('pagination');
    paginationContainer.innerHTML = ''; // Clear existing pagination

    for (let i = 1; i <= pageCount; i++) {
        const button = document.createElement('button');
        button.classList.add('page-button');
        button.textContent = i;
        paginationContainer.appendChild(button);
    }
};


const updateJsonData = (fc, mc) => {
    document.querySelectorAll('#offerings-table tbody tr').forEach(row => {
        if(row.dataset.fc === fc && row.dataset.mc === mc){
            const inputs = row.querySelectorAll('input');
            jsonData.forEach(entry => {    
                if (entry[0] === fc) {
                    const offerings = {};                    
                    Constants.FIELDS.forEach((key, index) => {
                        const value = parseFloat(inputs[index].value) || 0;
                        if (value !== 0) offerings[key] = value;
                    });
                    
                    entry[1].offerings[mc] = {
                        NAME: row.querySelector('td#name').innerHTML,
                        ...offerings
                    };
                }
            });
        } 
    });
    console.log(jsonData);
    
};

const search = () => {
    const searchValue = document.getElementById('searchInput').value.toLowerCase();
    const searchBy = document.querySelector('input[name="searchBy"]:checked').value;
    if(!jsonData) return;
    const filteredData = jsonData.filter(([fc, { offerings }]) =>
        searchBy === 'fc' ? fc.includes(searchValue) :
            Object.values(offerings).some(({ NAME }) => NAME && NAME.toLowerCase().includes(searchValue))
    );
    renderTable(filteredData);
    updatePagination(filteredData);
};

const savedata = () => {
    if (confirm("Are you sure you want to save this data?")) {
        
        // Generate two random numbers and a random operator (+ or -)
        const num1 = Math.floor(Math.random() * 20) + 1;
        const num2 = Math.floor(Math.random() * 20) + 1;
        const operator = Math.random() > 0.5 ? '+' : '-';
        
        // Calculate the answer based on the operator
        let answer;
        if (operator === '+') {
            answer = num1 + num2;
        } else {
            answer = num1 - num2;
        }
        
        const userAnswer = prompt(`Please solve: ${num1} ${operator} ${num2} = ?`);

        if (parseInt(userAnswer) === answer) {
            if (confirm("All data will be modified. Do you want to proceed?")) {                
                localStorage.setItem(Constants.OFFERINGS_DETAILS_KEY, JSON.stringify(Object.fromEntries(jsonData)));
                alert("Data saved successfully!");
            } else {
                alert("Data save canceled.");
            }
        } else {
            alert("Incorrect CAPTCHA. Data save canceled.");
        }

    } else {
        alert("Data save canceled.");
    }
}







// Load data from local storage
window.addEventListener('load', async () => { 
    const data = localStorage.getItem(Constants.OFFERINGS_DETAILS_KEY);
    jsonData = Object.entries(JSON.parse(data));
    renderTable(jsonData);
});

// Load data from given json file
document.getElementById('fileInput').addEventListener('change', function (e) {
    const fileReader = new FileReader();    
    fileReader.onload = function () {
        jsonData = Object.entries(JSON.parse(fileReader.result));
        renderTable(jsonData);
        updatePagination(jsonData);
    };
    fileReader.readAsText(e.target.files[0]);
});

document.getElementById('searchButton').addEventListener('click', savedata);
document.getElementById('searchInput').addEventListener('input', search);
document.querySelectorAll('input[name="searchBy"]').forEach(radio =>
    radio.addEventListener('change', search)
);

document.getElementById('offerings-table').addEventListener('click', function (e) {
    if (e.target.classList.contains('edit-button')) {
        const row = e.target.closest('tr');
        Array.from(row.querySelectorAll('input')).forEach(input => input.disabled = !input.disabled);
        e.target.textContent = e.target.textContent === 'EDIT' ? 'SAVE' : 'EDIT';
        if (e.target.textContent === 'EDIT') updateJsonData(row.dataset.fc, row.dataset.mc);
    }
});

document.getElementById('downloadButton').addEventListener('click', function () {
    // updateJsonData();
    if(!jsonData) return;
    const blob = new Blob([JSON.stringify(Object.fromEntries(jsonData), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'offerings.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
});

document.getElementById('pagination').addEventListener('click', function (e) {
    if (e.target.classList.contains('page-button')) {
        currentPage = parseInt(e.target.textContent);
        renderTable(jsonData);
    }
});
