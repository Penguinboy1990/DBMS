/*James Letts
Database Management Systems
12/04/2026
Final Project*/

const connect = require('./connect.js');

async function loginFunction(req, res, next) {
    // Get Username req.body.uname
    // Get Password req.body.psw
    // Get cookie req.body.remember (Either 'on' or DNE)
    const email = req.body.email;
    const password = req.body.psw;
    const shouldRemember = req.body.remember;
    // Validate all inputs
    if(!validateEmail(email)) {
        return res.status(401).json({ error: 'Invalid Email' });
    }

    if(!validatePassword(password)) {
        return res.status(401).json({ error: 'Invalid pass.' });
    }

    // Return any unnecessary mistakes

    // Check if the username exists
    if (!(await connect.getUserID(email))) {
        return res.status(401).json({ error: 'Invalid user' });
    }

    const passCheck = await connect.getPassword(email);
    
    // Check if the password is incorrect
    if(passCheck != password) {
        return res.status(401).json({ error: 'Invalid password.' });
    }
    
    // Correct Login Info

    // Store login information in the session
    req.session.email = email;
    const organizerID = await connect.getUserID(email);
    if (!organizerID || organizerID == -1) {
        console.log("Unable to grab organizerID");
        return res.status(401).json({ error: 'Invalid user' });
    }
    req.session.organizerID = organizerID;
    const oName = await connect.getName(organizerID);
    req.session.organizerName = oName;
    if (!oName || oName == -1) {
        return res.status(500).json({ error: 'Unable to retrieve organizer name' });
    }
    // Change duration depending on remember me
    if(shouldRemember) {
        req.session.cookie.maxAge = 30 * 24 * 60 * 60 * 1000;
    } else {
        req.session.cookie.maxAge = 24 * 60 * 60 * 1000;
    }
    // Return an error message otherwise
    req.session.save(err => {
        if (err) return next(err);
        return res.redirect('/?oName=' + oName);
    });

}

async function registerFunction(req, res, next) {
    const oName = req.body.organizerName;
    const phone = req.body.phone;
    const email = req.body.email;
    const company = req.body.company;
    const password = req.body.psw1;
    const shouldRemember = req.body.remember;

    // User sends username, email, password, remember

    // Validate: Username, email, password
    if(!validateName(oName)) {
        return res.status(401).json({ error: 'Invalid username.' });
    }

    if(!validateEmail(email)) {
        return res.status(401).json({ error: 'Invalid Email.' });
    }

    if(!validatePassword(password)) {
        return res.status(401).json({ error: 'Password.' });
    }

    // Check if the email and username already exists

    // Add everything to the database
    const success = await connect.createUser(oName, phone, email, company, password);
    if (success == -1) {
        return res.status(401).json({ error: 'Error Creating User Account' });
    }

    // Return a cookie with login information (If succeed)
    const organizerID = await connect.getUserID(email);

    if (!organizerID || organizerID == -1) {
        return res.status(500).json({
            error: 'Unable to retrieve organizer ID'
        });
    }

    req.session.organizerID = organizerID;
    req.session.organizerName = oName;
    req.session.email = email;

    // Change duration depending on remember me
    if(shouldRemember) {
        req.session.cookie.maxAge = 30 * 24 * 60 * 60 * 1000;
    } else {
        req.session.cookie.maxAge = 24 * 60 * 60 * 1000;
    }
    // Return an error message otherwise
    req.session.save(err => {
        if (err) return next(err);
        return res.redirect('/?oName=' + oName);
    });

}

function validateName(name) {
    console.log("Check")
    if (name == "") {
        return false;
    }

    // Check that the length is correct (Must be between 8 and 40)
    if (name.length < 8 || name.length > 100) {
        return false;
    } 

    // Check for illegal inputs (Allow only alpha-numeric + nonstarting spaces, hyphens, and understores)
    const alphaNum = /^[A-Za-z0-9][A-Za-z0-9 _-]*$/
    return alphaNum.test(name)
}

function validatePassword(password) {
    
    if (password == "") {
        console.log("CheckPass1")
        return false;
    }

    // Check that the length is correct (Must be between 8 and 24)
    if (password.length < 3 || password.length > 25) {
        console.log("CheckPass2")
        return false;
    }

    return true;
}

function validateEmail(email) {
    if (email == "") {
        console.log("CheckEmail")
        return false;
    }

    const pattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return pattern.test(email)
}

module.exports = { loginFunction, registerFunction };