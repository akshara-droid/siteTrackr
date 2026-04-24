const crypto = require('crypto');

const generateHash = (content) => {
    return crypto.createHash('md5').update(content).digest('hex');
};

const getDiff = (oldContent, newContent) => {
    const oldLines = oldContent.split('\n');
    const newLines = newContent.split('\n');

    const added = [];
    const removed = [];

    oldLines.forEach((line) => {
        if (!newLines.includes(line) && line.trim()) {
            removed.push(line.trim());
        }
    });

    newLines.forEach((line) => {
        if (!oldLines.includes(line) && line.trim()) {
            added.push(line.trim());
        }
    });

    return {
        added,
        removed,
        hasChanges: added.length > 0 || removed.length > 0,
        summary: `${added.length} lines added, ${removed.length} lines removed`
    };
};

const detectChange = (oldContent, newContent) => {
    const oldHash = generateHash(oldContent);
    const newHash = generateHash(newContent);

    if (oldHash === newHash) {
        return { changed: false };
    }

    const diff = getDiff(oldContent, newContent);

    return {
        changed: true,
        oldHash,
        newHash,
        diff
    };
};

module.exports = { generateHash, getDiff, detectChange };