const fs = require('fs');
const path = require('path');
const https = require('https');
const FormData = require('form-data');

async function upscaler(filePath) {
  const apiKey = '985946268373735';
  const cloudName = 'dtz0urit6';
  const uploadPreset = 'cloudinary-tools';
  
  const timestamp = Math.floor(Date.now() / 1000);
  
  const signRes = await new Promise((resolve, reject) => {
    const data = JSON.stringify({
      paramsToSign: {
        timestamp: timestamp,
        upload_preset: uploadPreset,
        source: 'ml'
      }
    });
    
    const options = {
      hostname: 'cloudinary-tools.netlify.app',
      path: '/.netlify/functions/sign-upload-params',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Origin': 'https://cloudinary.com',
        'Referer': 'https://cloudinary.com/'
      }
    };
    
    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => resolve(JSON.parse(body)));
    });
    
    req.on('error', reject);
    req.write(data);
    req.end();
  });
  
  const fileStream = fs.createReadStream(filePath);
  const form = new FormData();
  
  form.append('file', fileStream);
  form.append('api_key', apiKey);
  form.append('timestamp', timestamp);
  form.append('upload_preset', uploadPreset);
  form.append('source', 'ml');
  form.append('signature', signRes.signature);
  
  const uploadRes = await new Promise((resolve, reject) => {
    const options = {
      hostname: 'api.cloudinary.com',
      path: `/v1_1/${cloudName}/auto/upload`,
      method: 'POST',
      headers: {
        ...form.getHeaders(),
        'Origin': 'https://upload-widget.cloudinary.com',
        'Referer': 'https://upload-widget.cloudinary.com/'
      }
    };
    
    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => resolve(JSON.parse(body)));
    });
    
    req.on('error', reject);
    form.pipe(req);
  });
  
  return {
    url: uploadRes.secure_url,
    publicId: uploadRes.public_id,
    width: uploadRes.width,
    height: uploadRes.height,
    format: uploadRes.format
  };
}

module.exports = upscaler
