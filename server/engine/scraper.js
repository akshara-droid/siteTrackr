const axios = require('axios');
const cheerio = require('cheerio');

const scrapePage = async (url) => {
    try {
        const response = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            },
            timeout: 15000
        });

        const $ = cheerio.load(response.data);

        $('script').remove();
        $('style').remove();
        $('nav').remove();
        $('footer').remove();

        const text = $('body').text()
            .replace(/\s+/g, ' ')
            .trim();

        return {
            success: true,
            content: text,
            html: response.data
        };

    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
};

module.exports = { scrapePage };