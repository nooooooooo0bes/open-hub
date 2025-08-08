const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = process.env.DB_PATH || './database.sqlite';

let db;

function getDatabase() {
  if (!db) {
    db = new sqlite3.Database(DB_PATH, (err) => {
      if (err) {
        console.error('Error opening database:', err);
      } else {
        console.log('Connected to SQLite database');
      }
    });
  }
  return db;
}

async function initDatabase() {
  const db = getDatabase();
  
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Universities table
      db.run(`
        CREATE TABLE IF NOT EXISTS universities (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL UNIQUE,
          domain TEXT NOT NULL UNIQUE,
          country TEXT NOT NULL,
          city TEXT,
          logo_url TEXT,
          verified BOOLEAN DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Users table
      db.run(`
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          email TEXT NOT NULL UNIQUE,
          password_hash TEXT NOT NULL,
          first_name TEXT NOT NULL,
          last_name TEXT NOT NULL,
          username TEXT NOT NULL UNIQUE,
          university_id INTEGER,
          year_of_study INTEGER,
          major TEXT,
          bio TEXT,
          profile_picture TEXT,
          is_verified BOOLEAN DEFAULT 0,
          verification_token TEXT,
          is_active BOOLEAN DEFAULT 1,
          last_seen DATETIME DEFAULT CURRENT_TIMESTAMP,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (university_id) REFERENCES universities (id)
        )
      `);

      // Posts table
      db.run(`
        CREATE TABLE IF NOT EXISTS posts (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          content TEXT NOT NULL,
          image_url TEXT,
          post_type TEXT DEFAULT 'general',
          visibility TEXT DEFAULT 'public',
          likes_count INTEGER DEFAULT 0,
          comments_count INTEGER DEFAULT 0,
          shares_count INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users (id)
        )
      `);

      // Comments table
      db.run(`
        CREATE TABLE IF NOT EXISTS comments (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          post_id INTEGER NOT NULL,
          user_id INTEGER NOT NULL,
          content TEXT NOT NULL,
          parent_comment_id INTEGER,
          likes_count INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (post_id) REFERENCES posts (id),
          FOREIGN KEY (user_id) REFERENCES users (id),
          FOREIGN KEY (parent_comment_id) REFERENCES comments (id)
        )
      `);

      // Likes table
      db.run(`
        CREATE TABLE IF NOT EXISTS likes (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          target_id INTEGER NOT NULL,
          target_type TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users (id),
          UNIQUE(user_id, target_id, target_type)
        )
      `);

      // Connections/Friends table
      db.run(`
        CREATE TABLE IF NOT EXISTS connections (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          requester_id INTEGER NOT NULL,
          addressee_id INTEGER NOT NULL,
          status TEXT DEFAULT 'pending',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (requester_id) REFERENCES users (id),
          FOREIGN KEY (addressee_id) REFERENCES users (id),
          UNIQUE(requester_id, addressee_id)
        )
      `);

      // Groups table
      db.run(`
        CREATE TABLE IF NOT EXISTS groups (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          description TEXT,
          university_id INTEGER,
          creator_id INTEGER NOT NULL,
          is_public BOOLEAN DEFAULT 1,
          member_count INTEGER DEFAULT 1,
          cover_image TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (university_id) REFERENCES universities (id),
          FOREIGN KEY (creator_id) REFERENCES users (id)
        )
      `);

      // Group members table
      db.run(`
        CREATE TABLE IF NOT EXISTS group_members (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          group_id INTEGER NOT NULL,
          user_id INTEGER NOT NULL,
          role TEXT DEFAULT 'member',
          joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (group_id) REFERENCES groups (id),
          FOREIGN KEY (user_id) REFERENCES users (id),
          UNIQUE(group_id, user_id)
        )
      `);

      // Messages table
      db.run(`
        CREATE TABLE IF NOT EXISTS messages (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          sender_id INTEGER NOT NULL,
          receiver_id INTEGER,
          group_id INTEGER,
          content TEXT NOT NULL,
          message_type TEXT DEFAULT 'text',
          file_url TEXT,
          is_read BOOLEAN DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (sender_id) REFERENCES users (id),
          FOREIGN KEY (receiver_id) REFERENCES users (id),
          FOREIGN KEY (group_id) REFERENCES groups (id)
        )
      `);

      // Events table
      db.run(`
        CREATE TABLE IF NOT EXISTS events (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          description TEXT,
          creator_id INTEGER NOT NULL,
          university_id INTEGER,
          location TEXT,
          start_date DATETIME NOT NULL,
          end_date DATETIME,
          is_public BOOLEAN DEFAULT 1,
          max_attendees INTEGER,
          current_attendees INTEGER DEFAULT 0,
          cover_image TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (creator_id) REFERENCES users (id),
          FOREIGN KEY (university_id) REFERENCES universities (id)
        )
      `);

      // Event attendees table
      db.run(`
        CREATE TABLE IF NOT EXISTS event_attendees (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          event_id INTEGER NOT NULL,
          user_id INTEGER NOT NULL,
          status TEXT DEFAULT 'going',
          registered_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (event_id) REFERENCES events (id),
          FOREIGN KEY (user_id) REFERENCES users (id),
          UNIQUE(event_id, user_id)
        )
      `);

      // Insert some sample universities
      db.run(`
        INSERT OR IGNORE INTO universities (name, domain, country, city, verified) VALUES
        ('Harvard University', 'harvard.edu', 'USA', 'Cambridge', 1),
        ('Stanford University', 'stanford.edu', 'USA', 'Stanford', 1),
        ('MIT', 'mit.edu', 'USA', 'Cambridge', 1),
        ('University of Oxford', 'ox.ac.uk', 'UK', 'Oxford', 1),
        ('University of Cambridge', 'cam.ac.uk', 'UK', 'Cambridge', 1),
        ('University of Toronto', 'utoronto.ca', 'Canada', 'Toronto', 1),
        ('ETH Zurich', 'ethz.ch', 'Switzerland', 'Zurich', 1),
        ('National University of Singapore', 'nus.edu.sg', 'Singapore', 'Singapore', 1),
        ('University of Melbourne', 'unimelb.edu.au', 'Australia', 'Melbourne', 1),
        ('Technical University of Munich', 'tum.de', 'Germany', 'Munich', 1)
      `, (err) => {
        if (err) {
          console.error('Error inserting sample universities:', err);
          reject(err);
        } else {
          console.log('Database tables created and sample data inserted');
          resolve();
        }
      });
    });
  });
}

function closeDatabase() {
  if (db) {
    db.close((err) => {
      if (err) {
        console.error('Error closing database:', err);
      } else {
        console.log('Database connection closed');
      }
    });
  }
}

module.exports = {
  getDatabase,
  initDatabase,
  closeDatabase
};