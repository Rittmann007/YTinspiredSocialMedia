var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
const dotenv = require('dotenv');
dotenv.config()
const connectdb = require('./config/db')

var indexRouter = require('./routes/index');
var usersRouter = require('./routes/users');


connectdb()

var app = express();

// view engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

app.use(logger('dev'));
app.use(express.json({limit: "20kb"})); // to accept json data
app.use(express.urlencoded({ extended: false })); // to accept data in url and encode it
app.use(cookieParser()); // to perform crud operations in browser cookies using our server
app.use(express.static(path.join(__dirname, 'public'))); //in public folder we are storing our static assets

app.use('/', indexRouter);
app.use('/api/v1/users', usersRouter);

// catch 404 and forward to error handler
app.use(function(req, res, next) {
  next(createError(404));
});

// error handler
app.use(function(err, req, res, next) {
  // set locals, only providing error in development
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  // render the error page
  res.status(err.status || 500);
  res.render('error');
});

module.exports = app;
