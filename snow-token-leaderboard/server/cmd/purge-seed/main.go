package main

import (
	"database/sql"
	"fmt"
	"os"

	_ "modernc.org/sqlite"
)

func main() {
	path := "/data/leaderboard.db"
	if len(os.Args) > 1 {
		path = os.Args[1]
	}
	db, err := sql.Open("sqlite", "file:"+path+"?_pragma=busy_timeout(5000)")
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
	defer db.Close()
	tx, err := db.Begin()
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
	usage, err := tx.Exec("DELETE FROM usage_daily WHERE client_id LIKE 'seed-user-%'")
	if err != nil {
		_ = tx.Rollback()
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
	users, err := tx.Exec("DELETE FROM users WHERE client_id LIKE 'seed-user-%'")
	if err != nil {
		_ = tx.Rollback()
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
	if err := tx.Commit(); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
	usageRows, _ := usage.RowsAffected()
	userRows, _ := users.RowsAffected()
	fmt.Printf("removed usage rows=%d users=%d\n", usageRows, userRows)
}
