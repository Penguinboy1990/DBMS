-- Set up database
create database EventPlanner;
use EventPlanner;
set SQL_SAFE_UPDATES = 0;
set FOREIGN_KEY_CHECKS = 0;

-- creating tables with primary keys and foreign keys
-- created one at a time, then imported the CSV file upon creating THAT table
-- Table: Event
create table eventList (
	eventID int primary key,
    eventName varchar(100) not null, 
    eventTime time,
    eventDate date not null,
    itinerary varchar(1000),
    category varchar(50),
    address varchar(200),
    requests varchar(3000),
    organizerID int not null
);

-- Table: organizer
create table organizer(
    organizerName varchar(100),
    phone int,
    email varchar(100),
    company varchar(100),
    organizerID int primary key
);

-- Table: guestList
create table guestList(
	eventID int primary key,
    partySize int,
    guests varchar(3000)
);

-- Testing all the tables / CSV files
select * from guestList;
select * from eventlist;
select * from organizer;
-- ========================
