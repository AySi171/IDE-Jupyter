# Jupyter IDE with UI-based Python Debugger

A web-based Integrated Development Environment (IDE) for Python coding with Jupyter notebook-style interface and visual debugging capabilities.

## Features

- **Code Editor**: Syntax-highlighted Python editor with CodeMirror
- **Multiple Cells**: Add and manage multiple code cells like Jupyter notebooks
- **Interactive Execution**: Run Python code and see results immediately
- **UI-based Debugging**: Visual debugging panel with:
  - Breakpoint management (click line numbers to set breakpoints)
  - Step Over, Step Into, Continue controls
  - Variables inspector showing current variable values and types
  - Call stack viewer
- **Kernel Management**: Restart kernel to clear state
- **Modern UI**: Clean, responsive design with gradient backgrounds

## Project Structure

```
jupyter_ide/
├── app.py                 # Flask backend with Jupyter kernel integration
├── requirements.txt       # Python dependencies
├── templates/
│   └── index.html        # Main HTML template
└── static/
    ├── css/
    │   └── style.css     # Styling for the IDE
    └── js/
        └── app.js        # Frontend JavaScript logic
```

## Installation

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Make sure you have a Python kernel installed:
```bash
python -m ipykernel install --user
```

## Running the Application

```bash
python app.py
```

Then open your browser and navigate to:
```
http://localhost:5000
```

## Usage

### Running Code
1. Write Python code in the editor
2. Click "▶ Run Cell" to execute
3. View output in the output area below

### Debugging
1. Click "🐛 Debug Mode" to enable debugging
2. Click on line numbers in the gutter to set breakpoints (they'll turn red)
3. Use debug controls:
   - **Step Over**: Execute current line, skip over function calls
   - **Step Into**: Step into function calls
   - **Continue**: Continue execution until next breakpoint
   - **Stop**: Stop debugging and restart kernel
4. View variables in the Variables panel
5. View call stack in the Call Stack panel

### Managing Cells
- Click "+ Add Cell" to add new code cells
- Click "✕ Remove" to delete cells

### Kernel Management
- Click "🔄 Restart Kernel" to clear all variables and reset the execution state

## Requirements

- Python 3.8+
- Flask 3.0.0
- jupyter-client 8.6.0
- ipykernel 6.28.0

## Technologies Used

- **Backend**: Flask, Jupyter Client, IPython Kernel
- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Editor**: CodeMirror
- **Styling**: Custom CSS with modern gradients

## License

MIT License
