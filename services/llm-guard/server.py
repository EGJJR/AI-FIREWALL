#!/usr/bin/env python3
"""
Simple HTTP server wrapper for LLM-Guard
"""
from flask import Flask, request, jsonify
from llm_guard import scan_input, scan_output
from llm_guard.scanners import PromptInjection, Toxicity, BanCode, BanCompetitors, Regex

app = Flask(__name__)

@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'healthy'}), 200

@app.route('/scan/input', methods=['POST'])
def scan_input_endpoint():
    try:
        data = request.json
        text = data.get('text', '')
        scanners_config = data.get('scanners', {})
        
        # Configure scanners
        scanners = []
        if scanners_config.get('PromptInjection', True):
            scanners.append(PromptInjection())
        if scanners_config.get('Toxicity', True):
            scanners.append(Toxicity())
        if scanners_config.get('BanCode', True):
            scanners.append(BanCode())
        if scanners_config.get('BanCompetitors', False):
            scanners.append(BanCompetitors())
        if scanners_config.get('Regex', True):
            scanners.append(Regex())
        
        # Scan input
        result = scan_input(text, scanners)
        
        return jsonify({
            'is_safe': result.is_safe,
            'scanners': [
                {
                    'scanner': scanner.__class__.__name__,
                    'risk_score': getattr(result, 'risk_score', 0.0),
                    'reason': getattr(result, 'reason', ''),
                    'pattern': getattr(result, 'pattern', '')
                }
                for scanner in scanners
            ]
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/scan/output', methods=['POST'])
def scan_output_endpoint():
    try:
        data = request.json
        text = data.get('text', '')
        scanners_config = data.get('scanners', {})
        
        # Configure scanners
        scanners = []
        if scanners_config.get('Toxicity', True):
            scanners.append(Toxicity())
        if scanners_config.get('BanCode', True):
            scanners.append(BanCode())
        if scanners_config.get('Regex', True):
            scanners.append(Regex())
        
        # Scan output
        result = scan_output(text, scanners)
        
        return jsonify({
            'is_safe': result.is_safe,
            'scanners': [
                {
                    'scanner': scanner.__class__.__name__,
                    'risk_score': getattr(result, 'risk_score', 0.0),
                    'reason': getattr(result, 'reason', ''),
                    'pattern': getattr(result, 'pattern', '')
                }
                for scanner in scanners
            ]
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    import os
    port = int(os.environ.get('PORT', 5001))
    app.run(host='0.0.0.0', port=port, debug=False)

