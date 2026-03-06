const express = require('express');
const axios = require('axios');
const app = express();

// ڕێگەدان بە ئەپەکەی تۆ
app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    next();
});

app.get('/api/get_stream', async (req, res) => {
    const tmdbId = req.query.id;
    if (!tmdbId) {
        return res.status(400).json({ error: "تکایە ئایدی فیلمەکە بنێرە!" });
    }

    try {
        const targetUrl = `https://vidsrc.me/embed/movie?tmdb=${tmdbId}`;
        const response = await axios.get(targetUrl, {
            headers: { 
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36", 
                "Referer": "https://vidsrc.me/" 
            }
        });

        let htmlData = response.data;
        
        // ١. گەڕان بەدوای دەرگا شاراوەکە (ئایفرەیم)
        const iframeMatch = htmlData.match(/<iframe[^>]+src="([^"]+)"/i);
        
        if (iframeMatch && iframeMatch[1]) {
            let iframeUrl = iframeMatch[1];
            if (iframeUrl.startsWith('//')) iframeUrl = 'https:' + iframeUrl;
            
            // ٢. هەڵکوتانە سەر دەرگا شاراوەکە
            const iframeRes = await axios.get(iframeUrl, {
                headers: { 
                    "User-Agent": "Mozilla/5.0", 
                    "Referer": targetUrl 
                }
            });
            htmlData = iframeRes.data;
        }

        // ٣. گەڕان بەدوای بەستەرە خاوەکە چ بە ئاشکرا بێت یان شاردراوە (کۆدکراو)
        const streamRegex = /(https:\/\/[^\s"'<>]+\.m3u8[^\s"'<>]*)/;
        const base64Regex = /(aHR0c[a-zA-Z0-9+/=]+)/g; 

        let streamUrl = null;

        // پشکنینی یەکەم: ئایا بە ئاشکرا دانراوە؟
        const match = htmlData.match(streamRegex);
        if (match && match[1]) {
            streamUrl = match[1];
        } else {
            // پشکنینی دووەم: ئایا بە قوفڵی بەیس٦٤ شاردراوەتەوە؟
            const b64Matches = htmlData.match(base64Regex);
            if (b64Matches) {
                for (let b64 of b64Matches) {
                    try {
                        let decoded = Buffer.from(b64, 'base64').toString('utf-8');
                        if (decoded.includes('.m3u8')) {
                            streamUrl = decoded;
                            break;
                        }
                    } catch (e) {}
                }
            }
        }

        if (streamUrl) {
            return res.json({ 
                success: true, 
                movie_id: tmdbId, 
                stream_url: streamUrl 
            });
        } else {
            return res.status(404).json({ 
                success: false, 
                message: "بەستەرەکە دیسانەوە بە توندی قوفڵ دراوە، پێویستی بە شیکاری زیاترە." 
            });
        }

    } catch (error) {
        return res.status(500).json({ success: false, error: "کێشە لە ناوەندی دەرهێنەرەکە ڕوویدا." });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`مێشکی دەرهێنەرەکە بەئاگا هات 🚀`);
});

module.exports = app;
