// Jupyter IDE with UI Debugger - Frontend JavaScript

let sessionId = 'default';
let editor;
let debugMode = false;
let breakpoints = [];
let cellCounter = 1;

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeEditor();
    setupEventListeners();
    createSession();
});

function initializeEditor() {
    const textarea = document.getElementById('codeEditor');
    editor = CodeMirror.fromTextArea(textarea, {
        mode: 'python',
        theme: 'dracula',
        lineNumbers: true,
        autoCloseBrackets: true,
        matchBrackets: true,
        indentUnit: 4,
        tabSize: 4,
        lineWrapping: true
    });

    // Set default code
    editor.setValue(`# Welcome to Jupyter IDE with UI Debugger!
# Try running some Python code below

def fibonacci(n):
    """Calculate fibonacci sequence"""
    if n <= 1:
        return n
    else:
        return fibonacci(n-1) + fibonacci(n-2)

# Calculate first 10 fibonacci numbers
result = [fibonacci(i) for i in range(10)]
print(f"Fibonacci sequence: {result}")

# You can also debug this code by clicking the Debug Mode button
x = 42
y = "Hello, World!"
z = [1, 2, 3, 4, 5]
`);

    // Handle breakpoint clicks
    editor.on('gutterClick', function(cm, line) {
        toggleBreakpoint(line + 1);
    });
}

function setupEventListeners() {
    document.getElementById('runBtn').addEventListener('click', runCode);
    document.getElementById('debugBtn').addEventListener('click', toggleDebugMode);
    document.getElementById('restartBtn').addEventListener('click', restartKernel);
    document.getElementById('stepOverBtn').addEventListener('click', () => debugStep('next'));
    document.getElementById('stepIntoBtn').addEventListener('click', () => debugStep('step'));
    document.getElementById('continueBtn').addEventListener('click', () => debugStep('continue'));
    document.getElementById('stopBtn').addEventListener('click', stopDebugging);
}

async function createSession() {
    try {
        const response = await fetch('/api/session', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({session_id: sessionId})
        });
        const data = await response.json();
        console.log('Session created:', data);
    } catch (error) {
        console.error('Error creating session:', error);
    }
}

async function runCode() {
    const code = editor.getValue();
    const outputArea = document.getElementById('outputArea');
    
    // Clear previous output
    outputArea.innerHTML = '<div class="running-indicator"></div>Running...';
    
    try {
        const response = await fetch('/api/execute', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                session_id: sessionId,
                code: code,
                debug: debugMode
            })
        });
        
        const data = await response.json();
        displayOutput(data.outputs);
        
        // Update variables panel
        await updateVariables();
        
    } catch (error) {
        outputArea.innerHTML = `<div class="output-error">Error: ${error.message}</div>`;
    }
}

function displayOutput(outputs) {
    const outputArea = document.getElementById('outputArea');
    outputArea.innerHTML = '';
    
    if (!outputs || outputs.length === 0) {
        outputArea.innerHTML = '<div class="output-placeholder">No output</div>';
        return;
    }
    
    outputs.forEach(output => {
        const div = document.createElement('div');
        
        if (output.type === 'result' || output.type === 'display') {
            div.className = 'output-result';
            if (output.data['text/plain']) {
                div.textContent = output.data['text/plain'];
            } else if (output.data['text/html']) {
                div.innerHTML = output.data['text/html'];
            }
        } else if (output.type === 'stream') {
            div.className = 'output-stream';
            div.textContent = output.text;
        } else if (output.type === 'error') {
            div.className = 'output-error';
            div.innerHTML = `<strong>${output.ename}:</strong> ${output.evalue}`;
            if (output.traceback) {
                div.innerHTML += '<pre>' + output.traceback.join('\n') + '</pre>';
            }
        } else if (output.type === 'stdout') {
            div.className = 'output-stream';
            div.textContent = output.text;
        } else if (output.type === 'stderr') {
            div.className = 'output-error';
            div.textContent = output.text;
        }
        
        outputArea.appendChild(div);
    });
}

function toggleDebugMode() {
    debugMode = !debugMode;
    const btn = document.getElementById('debugBtn');
    const debugButtons = document.querySelectorAll('.btn-debug');
    
    if (debugMode) {
        btn.textContent = '✓ Debug Mode ON';
        btn.style.background = '#48bb78';
        debugButtons.forEach(b => b.disabled = false);
    } else {
        btn.textContent = '🐛 Debug Mode';
        btn.style.background = '#ed8936';
        debugButtons.forEach(b => b.disabled = true);
    }
}

function toggleBreakpoint(line) {
    const index = breakpoints.indexOf(line);
    if (index > -1) {
        breakpoints.splice(index, 1);
        editor.removeLineClass(line - 1, 'wrap', 'breakpoint-active');
    } else {
        breakpoints.push(line);
        editor.addLineClass(line - 1, 'wrap', 'breakpoint-active');
    }
    
    updateBreakpointsList();
    saveBreakpoints();
}

function updateBreakpointsList() {
    const list = document.getElementById('breakpointsList');
    list.innerHTML = '';
    
    if (breakpoints.length === 0) {
        list.innerHTML = '<p class="hint">No breakpoints set</p>';
        return;
    }
    
    breakpoints.sort((a, b) => a - b).forEach(line => {
        const item = document.createElement('div');
        item.className = 'breakpoint-item';
        item.innerHTML = `
            <span class="breakpoint-line">Line ${line}</span>
            <button class="btn-small" onclick="removeBreakpoint(${line})">✕</button>
        `;
        list.appendChild(item);
    });
}

function removeBreakpoint(line) {
    const index = breakpoints.indexOf(line);
    if (index > -1) {
        breakpoints.splice(index, 1);
        editor.removeLineClass(line - 1, 'wrap', 'breakpoint-active');
        updateBreakpointsList();
        saveBreakpoints();
    }
}

async function saveBreakpoints() {
    try {
        await fetch('/api/breakpoints', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                session_id: sessionId,
                breakpoints: breakpoints
            })
        });
    } catch (error) {
        console.error('Error saving breakpoints:', error);
    }
}

async function debugStep(action) {
    try {
        const response = await fetch('/api/debug/step', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                session_id: sessionId,
                action: action
            })
        });
        
        const data = await response.json();
        
        if (data.outputs) {
            displayOutput(data.outputs);
        }
        
        if (data.variables) {
            displayVariables(data.variables);
        }
        
    } catch (error) {
        console.error('Debug step error:', error);
    }
}

async function updateVariables() {
    try {
        const response = await fetch(`/api/debug/variables?session_id=${sessionId}`);
        const data = await response.json();
        displayVariables(data.variables);
    } catch (error) {
        console.error('Error updating variables:', error);
    }
}

function displayVariables(variables) {
    const container = document.getElementById('variablesList');
    container.innerHTML = '';
    
    const varNames = Object.keys(variables);
    
    if (varNames.length === 0) {
        container.innerHTML = '<p class="hint">No variables in scope</p>';
        return;
    }
    
    varNames.forEach(name => {
        const item = document.createElement('div');
        item.className = 'variable-item';
        item.innerHTML = `
            <span class="variable-name">${name}</span>
            <span class="variable-type">${variables[name].type || 'unknown'}</span>
        `;
        container.appendChild(item);
    });
}

async function stopDebugging() {
    debugMode = false;
    const btn = document.getElementById('debugBtn');
    btn.textContent = '🐛 Debug Mode';
    btn.style.background = '#ed8936';
    
    const debugButtons = document.querySelectorAll('.btn-debug');
    debugButtons.forEach(b => b.disabled = true);
    
    // Restart kernel to clear debug state
    await restartKernel();
}

async function restartKernel() {
    try {
        const response = await fetch('/api/kernel/restart', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({session_id: sessionId})
        });
        
        const data = await response.json();
        
        if (data.status === 'restarted') {
            document.getElementById('outputArea').innerHTML = 
                '<div class="output-stream">Kernel restarted successfully</div>';
            
            // Clear breakpoints
            breakpoints.forEach(line => {
                editor.removeLineClass(line - 1, 'wrap', 'breakpoint-active');
            });
            breakpoints = [];
            updateBreakpointsList();
            
            // Clear variables
            document.getElementById('variablesList').innerHTML = 
                '<p class="hint">No variables in scope</p>';
        }
    } catch (error) {
        console.error('Error restarting kernel:', error);
    }
}

function addCell() {
    cellCounter++;
    const container = document.getElementById('cellsContainer');
    
    const cellDiv = document.createElement('div');
    cellDiv.className = 'cell-container';
    cellDiv.innerHTML = `
        <div class="cell-header">
            <span class="cell-label">In [${cellCounter}]:</span>
            <div class="cell-actions">
                <button class="btn-small" onclick="this.parentElement.parentElement.parentElement.remove()">✕ Remove</button>
            </div>
        </div>
        <textarea class="code-cell"></textarea>
        <div class="output-area">
            <div class="output-placeholder">Output will appear here...</div>
        </div>
    `;
    
    container.appendChild(cellDiv);
    
    // Initialize CodeMirror for new cell
    const textarea = cellDiv.querySelector('.code-cell');
    CodeMirror.fromTextArea(textarea, {
        mode: 'python',
        theme: 'dracula',
        lineNumbers: true,
        autoCloseBrackets: true,
        matchBrackets: true,
        indentUnit: 4,
        tabSize: 4,
        lineWrapping: true
    });
}

// Add CSS for breakpoint highlighting
const style = document.createElement('style');
style.textContent = `
    .breakpoint-active {
        background-color: rgba(245, 101, 101, 0.3) !important;
    }
    .CodeMirror-gutters {
        cursor: pointer;
    }
    .CodeMirror-gutter-marker {
        color: #f56565;
        font-weight: bold;
    }
`;
document.head.appendChild(style);
