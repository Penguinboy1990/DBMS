-- Jack Saunders
-- Database Management Systems
-- 12/3/2026
-- Final Project, to hold the server side data of the EventPlanner Final Project

-- Set up database
create database EventPlanner;
use EventPlanner;
set SQL_SAFE_UPDATES = 0;
set FOREIGN_KEY_CHECKS = 0;

-- creating tables with primary keys and foreign keys
-- created one at a time, then imported the CSV file upon creating THAT table
-- Table: organizer
create table organizer(
	organizerID int auto_increment primary key,
    organizerName varchar(100),
    phone int,
    email varchar(100),
    company varchar(100),
    psswrd varchar(50)
)ENGINE=InnoDB;
alter table organizer modify organizerID int not null auto_increment,
  add primary key (organizerID);

-- Table: eventList
create table eventList (
	eventID int auto_increment primary key,
    eventName varchar(100) not null, 
    eventTime time,
    eventDate date not null,
    itinerary varchar(1000),
    category varchar(50),
    address varchar(200),
    maxOcc int not null,
    organizerID int,
    foreign key (organizerID) references organizer(organizerID)
		on update cascade
)ENGINE=InnoDB;

-- Table: guestList
create table guestList(
	guestID int auto_increment primary key,
    partySize int,
    partyName varchar(100),
    eventID int not null,
    foreign key (eventID) references eventList(eventID)
		on update cascade
)ENGINE=InnoDB;

-- Testing all the tables / CSV files
select * from organizer;
select * from eventList;
select * from guestList;
-- ========================
