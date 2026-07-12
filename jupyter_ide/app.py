#!/usr/bin/env python3
"""
Jupyter Notebook IDE with UI-based Python Debugging
A Flask web application that provides a Jupyter-like coding experience
with visual debugging capabilities.
"""

import os
import json
import threading
import queue
from flask import Flask, render_template, request, jsonify
import jupyter_client
from jupyter_client import KernelManager

app = Flask(__name__)

# Store kernel instances per session
kernels = {}
kernel_locks = {}

def create_kernel(session_id):
    """Create a new Jupyter kernel for the session."""
    km = KernelManager(kernel_name='python3')
    km.start_kernel()
    kc = km.client()
    kc.start_channels()
    
    kernels[session_id] = {
        'km': km,
        'kc': kc,
        'debug_mode': False,
        'breakpoints': [],
        'current_frame': None,
        'stack_frames': [],
        'variables': {},
        'execution_queue': queue.Queue(),
        'debug_state': None
    }
    kernel_locks[session_id] = threading.Lock()
    return kernels[session_id]

def get_kernel(session_id):
    """Get or create a kernel for the session."""
    if session_id not in kernels:
        return create_kernel(session_id)
    return kernels[session_id]

def execute_code(kernel_data, code, debug=False):
    """Execute code in the kernel and return output."""
    kc = kernel_data['kc']
    
    # Set debug mode if requested
    if debug:
        kc.execute('%xmode Verbose', silent=True)
    
    # Execute the code
    msg_id = kc.execute(code)
    
    outputs = []
    while True:
        try:
            msg = kc.get_iopub_msg(timeout=5)
            msg_type = msg['header']['msg_type']
            content = msg['content']
            
            if msg_type == 'stream':
                outputs.append({
                    'type': content['name'],
                    'text': content['text']
                })
            elif msg_type == 'execute_result':
                outputs.append({
                    'type': 'result',
                    'data': content['data']
                })
            elif msg_type == 'display_data':
                outputs.append({
                    'type': 'display',
                    'data': content['data']
                })
            elif msg_type == 'error':
                outputs.append({
                    'type': 'error',
                    'ename': content['ename'],
                    'evalue': content['evalue'],
                    'traceback': content['traceback']
                })
            elif msg_type == 'status' and content['execution_state'] == 'idle':
                break
        except Exception as e:
            outputs.append({'type': 'error', 'text': str(e)})
            break
    
    return outputs

@app.route('/')
def index():
    """Render the main IDE interface."""
    return render_template('index.html')

@app.route('/api/session', methods=['POST'])
def create_session():
    """Create a new coding session."""
    session_id = request.json.get('session_id', 'default')
    get_kernel(session_id)
    return jsonify({'session_id': session_id, 'status': 'created'})

@app.route('/api/execute', methods=['POST'])
def execute():
    """Execute Python code."""
    data = request.json
    session_id = data.get('session_id', 'default')
    code = data.get('code', '')
    debug = data.get('debug', False)
    
    with kernel_locks.get(session_id, threading.Lock()):
        kernel_data = get_kernel(session_id)
        outputs = execute_code(kernel_data, code, debug)
    
    return jsonify({'outputs': outputs})

@app.route('/api/breakpoints', methods=['POST'])
def set_breakpoints():
    """Set breakpoints for debugging."""
    data = request.json
    session_id = data.get('session_id', 'default')
    breakpoints = data.get('breakpoints', [])
    
    kernel_data = get_kernel(session_id)
    kernel_data['breakpoints'] = breakpoints
    
    return jsonify({'status': 'success', 'breakpoints': breakpoints})

@app.route('/api/debug/step', methods=['POST'])
def debug_step():
    """Step through code in debug mode."""
    data = request.json
    session_id = data.get('session_id', 'default')
    action = data.get('action', 'next')  # next, step, continue, up, down
    
    kernel_data = get_kernel(session_id)
    kc = kernel_data['kc']
    
    # Send debug command
    if action == 'next':
        kc.input('!next')
    elif action == 'step':
        kc.input('!step')
    elif action == 'continue':
        kc.input('!continue')
    elif action == 'up':
        kc.input('!up')
    elif action == 'down':
        kc.input('!down')
    
    # Get current state
    outputs = []
    try:
        msg = kc.get_iopub_msg(timeout=2)
        if msg['header']['msg_type'] == 'stream':
            outputs.append({'type': 'stream', 'text': msg['content']['text']})
    except:
        pass
    
    # Get variables
    variables = get_variables(kernel_data)
    
    return jsonify({'outputs': outputs, 'variables': variables})

def get_variables(kernel_data):
    """Get current variables from the kernel."""
    kc = kernel_data['kc']
    variables = {}
    
    try:
        # Execute to get all variables
        msg_id = kc.execute('%whos', silent=True)
        
        while True:
            try:
                msg = kc.get_iopub_msg(timeout=2)
                msg_type = msg['header']['msg_type']
                
                if msg_type == 'stream' and msg['content']['name'] == 'stdout':
                    # Parse variable list
                    lines = msg['content']['text'].strip().split('\n')[2:]  # Skip header
                    for line in lines:
                        if line.strip():
                            parts = line.split()
                            if len(parts) >= 3:
                                var_name = parts[0]
                                var_type = parts[1]
                                variables[var_name] = {'type': var_type}
                elif msg_type == 'status' and msg['content']['execution_state'] == 'idle':
                    break
            except:
                break
    except:
        pass
    
    kernel_data['variables'] = variables
    return variables

@app.route('/api/debug/variables', methods=['GET'])
def get_variables_api():
    """Get current variables."""
    session_id = request.args.get('session_id', 'default')
    kernel_data = get_kernel(session_id)
    variables = get_variables(kernel_data)
    return jsonify({'variables': variables})

@app.route('/api/kernel/restart', methods=['POST'])
def restart_kernel():
    """Restart the kernel."""
    data = request.json
    session_id = data.get('session_id', 'default')
    
    if session_id in kernels:
        kernel_data = kernels[session_id]
        kernel_data['kc'].stop_channels()
        kernel_data['km'].shutdown_kernel()
        del kernels[session_id]
        del kernel_locks[session_id]
    
    get_kernel(session_id)
    return jsonify({'status': 'restarted'})

if __name__ == '__main__':
    print("Starting Jupyter IDE with Debug Support...")
    print("Open http://localhost:5000 in your browser")
    app.run(debug=False, host='0.0.0.0', port=5000, threaded=True)
