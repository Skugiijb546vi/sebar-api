const express = require('express');
const axios = require('axios');
const app = express();

// ڕێگەدان بە ئەپەکەی تۆ بۆ ئەوەی پەیوەندی بەم سێرڤەرەوە بکات
app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    next();
});

// ڕێڕەوی سەرەکی بۆ هێنانی فیلمەکان
app.get('/api/get_stream', async (req, res) => {
    const tmdbId = req.query.id;
    
    if (!tmdbId) {
        return res.status(400).json({ error: "تکایە ئایدی فیلمەکە بنێرە!" });
    }

    try {
        // ١. چوونە ناو ماڵپەڕە سەرەکییەکە بە شێوەیەکی شاراوە
        const targetUrl = `https://vidsrc.me/embed/movie?tmdb=${tmdbId}`;
        const response = await axios.get(targetUrl, {
            headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
                "Referer": "https://vidsrc.me/"
            }
        });

        const htmlData = response.data;

        // ٢. لێرەدا جادووەکە دەست پێدەکات: گەڕان بەدوای لینکی شاردراوەی m3u8
        // تێبینی: ماڵپەڕەکان بەردەوام شێوازی شاردنەوەکە دەگۆڕن، ئەمە بنچینەی گەڕانەکەیە
        const streamRegex = /(https:\/\/[^\s"'<>]+\.m3u8[^\s"'<>]*)/;
        const match = htmlData.match(streamRegex);

        if (match && match[1]) {
            // ئەگەر دۆزرایەوە، ڕاستەوخۆ دەینێرێتەوە بۆ ئەپەکەی تۆ!
            res.json({
                success: true,
                movie_id: tmdbId,
                stream_url: match[1]
            });
        } else {
            // ئەگەر بە قورسی کۆدکرابوو، پێویستی بە کردنەوەی قوفڵی ئاڵۆزتر دەبێت
            res.status(404).json({
                success: false,
                message: "لینکەکە نەدۆزرایەوە یان بە توندی قوفڵ دراوە."
            });
        }

    } catch (error) {
        res.status(500).json({ success: false, error: "کێشە لە سێرڤەری دەرهێنەرەکە هەیە." });
    }
});

// کارپێکردنی سێرڤەرەکە
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`سێرڤەری دەرهێنەر لەسەر پۆرتی ${PORT} کار دەکات 🚀`);
});

module.exports = app;
