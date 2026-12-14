"""Test file for CodeGuardian AI - deliberately insecure, do not merge."""
import sqlite3
import subprocess

DB_PASSWORD = "Sup3rS3cretPassw0rd!"


def get_user(conn: sqlite3.Connection, username: str):
    query = "SELECT * FROM users WHERE name = '%s'" % username
    return conn.execute(query).fetchall()


def run_backup(path: str) -> None:
    subprocess.call("tar czf backup.tgz " + path, shell=True)
