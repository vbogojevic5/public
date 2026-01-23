const crypto = require('crypto');

/**
 * Middleware to verify Slack request signatures
 * This ensures requests are actually coming from Slack
 */
const verifySlackRequest = (req, res, next) => {
  try {
    const slackSignature = req.headers['x-slack-signature'];
    const slackTimestamp = req.headers['x-slack-request-timestamp'];

    if (!slackSignature || !slackTimestamp) {
      return res.status(200).json({
        response_type: 'ephemeral',
        text: 'Missing verification headers'
      });
    }

    const currentTime = Math.floor(Date.now() / 1000);
    const requestTime = parseInt(slackTimestamp);
    
    if (Math.abs(currentTime - requestTime) > 300) {
      return res.status(200).json({
        response_type: 'ephemeral',
        text: 'Request timestamp too old'
      });
    }

    const slackSigningSecret = process.env.SLACK_SIGNING_SECRET;
    if (!slackSigningSecret) {
      console.warn('SLACK_SIGNING_SECRET not configured - skipping verification');
      return next();
    }

    let bodyString;
    if (req.rawBody) {
      bodyString = req.rawBody;
    } else if (req.body && Buffer.isBuffer(req.body)) {
      bodyString = req.body.toString();
    } else if (typeof req.body === 'string') {
      bodyString = req.body;
    } else {
      console.error('No raw body available for signature verification!');
      console.error('req.body type:', typeof req.body);
      console.error('req.body:', req.body);
      console.error('req.rawBody:', req.rawBody);
      return res.status(200).json({
        response_type: 'ephemeral',
        text: 'No raw body available for verification'
      });
    }

    const sigBaseString = `v0:${slackTimestamp}:${bodyString}`;
    
    const expectedSignature = crypto
      .createHmac('sha256', slackSigningSecret)
      .update(sigBaseString)
      .digest('hex');
    
    const expectedSignatureWithVersion = `v0=${expectedSignature}`;

    const receivedSignatureBuffer = Buffer.from(slackSignature, 'utf8');
    const expectedSignatureBuffer = Buffer.from(expectedSignatureWithVersion, 'utf8');
    
    if (receivedSignatureBuffer.length !== expectedSignatureBuffer.length) {
      return res.status(200).json({
        response_type: 'ephemeral',
        text: 'Invalid request signature'
      });
    }
    
    if (!crypto.timingSafeEqual(receivedSignatureBuffer, expectedSignatureBuffer)) {
      return res.status(200).json({
        response_type: 'ephemeral',
        text: 'Invalid request signature'
      });
    }

    next();
  } catch (error) {
    console.error('Slack verification error:', error);
    res.status(200).json({
      response_type: 'ephemeral',
      text: 'Error verifying request'
    });
  }
};

/**
 * Middleware to parse Slack request body
 * Slack sends form-encoded data, so we need to parse it
 */
const parseSlackBody = (req, res, next) => {
  try {
    
    req.rawBody = req.body;
    
    if (req.headers['content-type'] && req.headers['content-type'].includes('application/x-www-form-urlencoded')) {
      const querystring = require('querystring');
      const parsedBody = querystring.parse(req.body);
      req.body = parsedBody;
    }
    
    if (req.body && req.body.payload) {
      try {
        const payload = JSON.parse(req.body.payload);
        req.body = payload;
      } catch (parseError) {
        console.error('Error parsing Slack payload:', parseError);
        return res.status(200).json({
          response_type: 'ephemeral',
          text: 'Invalid request format'
        });
      }
    }

    next();
  } catch (error) {
    console.error('Slack body parsing error:', error);
    res.status(200).json({
      response_type: 'ephemeral',
      text: 'Error processing request'
    });
  }
};

/**
 * Combined middleware to handle Slack requests
 * This handles both verification and body parsing in the correct order
 */
const handleSlackRequest = (req, res, next) => {
  try {
    
    const slackSignature = req.headers['x-slack-signature'];
    const slackTimestamp = req.headers['x-slack-request-timestamp'];

    if (!slackSignature || !slackTimestamp) {
      return res.status(200).json({
        response_type: 'ephemeral',
        text: 'Missing verification headers'
      });
    }

    const currentTime = Math.floor(Date.now() / 1000);
    const requestTime = parseInt(slackTimestamp);
    
    if (Math.abs(currentTime - requestTime) > 300) {
      return res.status(200).json({
        response_type: 'ephemeral',
        text: 'Request timestamp too old'
      });
    }

    const slackSigningSecret = process.env.SLACK_SIGNING_SECRET;
    if (!slackSigningSecret) {
      console.warn('SLACK_SIGNING_SECRET not configured - skipping verification');
      return parseRequestBody(req, res, next);
    }

    const rawBody = req.rawBody || req.body;
    let bodyString;
    
    if (typeof rawBody === 'string') {
      bodyString = rawBody;
    } else if (Buffer.isBuffer(rawBody)) {
      bodyString = rawBody.toString('utf8');
    } else {
      bodyString = String(rawBody);
    }
    
    
    const sigBaseString = `v0:${slackTimestamp}:${bodyString}`;
    
    const expectedSignature = 'v0=' + crypto
      .createHmac('sha256', slackSigningSecret)
      .update(sigBaseString)
      .digest('hex');


    if (slackSignature !== expectedSignature) {
      return res.status(200).json({
        response_type: 'ephemeral',
        text: 'Invalid request signature'
      });
    }

    
    // Parse the body after verification
    parseRequestBody(req, res, next);

  } catch (error) {
    console.error('Slack request handling error:', error);
    res.status(200).json({
      response_type: 'ephemeral',
      text: 'Error processing request'
    });
  }
};

/**
 * Parse the request body based on content type
 */
const parseRequestBody = (req, res, next) => {
  try {
    if (req.body && req.body.payload) {
      try {
        const payload = JSON.parse(req.body.payload);
        req.body = payload;
      } catch (parseError) {
        console.error('Error parsing Slack payload:', parseError);
        return res.status(200).json({
          response_type: 'ephemeral',
          text: 'Invalid request format'
        });
      }
    }

    next();
  } catch (error) {
    console.error('Body parsing error:', error);
    res.status(200).json({
      response_type: 'ephemeral',
      text: 'Error parsing request body'
    });
  }
};

module.exports = {
  verifySlackRequest,
  parseSlackBody,
  handleSlackRequest
};
