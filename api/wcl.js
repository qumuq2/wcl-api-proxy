// api/wcl.js
const CLIENT_ID = process.env.WCL_CLIENT_ID;
const CLIENT_SECRET = process.env.WCL_CLIENT_SECRET;

let cachedToken = null;
let tokenExpires = 0;

// 获取或刷新 Access Token
async function getToken() {
    if (cachedToken && Date.now() < tokenExpires) {
        return cachedToken;
    }
    const response = await fetch('https://cn.warcraftlogs.com/oauth/token' , {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: `grant_type=client_credentials&client_id=${CLIENT_ID}&client_secret=${CLIENT_SECRET}`,
    });
    const data = await response.json();
    cachedToken = data.access_token;
    // 提前5分钟过期，避免边界情况
    tokenExpires = Date.now() + (data.expires_in - 300) * 1000; 
    return cachedToken;
}

export default async function handler(req, res) {
    // 只允许 GET 请求
    if (req.method !== 'GET') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        const token = await getToken();
        

        const query = req.query.query; 

        if (!query) {
            return res.status(400).json({ error: 'Missing query parameter' });
        }

        // 请求 WCL 真实 API
        const apiResponse = await fetch('https://cn.warcraftlogs.com/api/v2/client' , {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ query }),
        });

        const data = await apiResponse.json();
        res.status(200).json(data);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch data from WCL', details: error.message });
    }
}