// This ensures every response has the correct Edge headers
module.exports = (req, res, next) => {
    res.set({
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=59',
        'X-Content-Type-Options': 'nosniff'
    });
    next();
};