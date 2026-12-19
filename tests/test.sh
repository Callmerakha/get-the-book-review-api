#!/bin/bash
# Uji end-to-end modul Review Buku
B=http://localhost:3000
pass=0; fail=0
check() { # $1 nama, $2 expected_status, $3 actual_status, $4 body
  if [ "$2" = "$3" ]; then pass=$((pass+1)); echo "PASS  [$3] $1";
  else fail=$((fail+1)); echo "FAIL  [expected $2 got $3] $1 :: $4"; fi
}

echo "== UC-02 Melihat Review =="
r=$(curl -s -o /tmp/r.json -w "%{http_code}" -H "x-user-id: 1" "$B/api/reviews?book_id=1"); check "Lihat review buku 1" 200 "$r" "$(head -c 120 /tmp/r.json)"
r=$(curl -s -o /tmp/r.json -w "%{http_code}" -H "x-user-id: 4" "$B/api/reviews?book_id=5"); check "Alt flow: buku tanpa ulasan" 200 "$r" "$(grep -o 'Belum ada ulasan[^"]*' /tmp/r.json)"
r=$(curl -s -o /tmp/r.json -w "%{http_code}" -H "x-user-id: 1" "$B/api/reviews?book_id=999"); check "Buku tidak ada -> 404" 404 "$r" "$(head -c 100 /tmp/r.json)"
r=$(curl -s -o /tmp/r.json -w "%{http_code}" "$B/api/reviews?book_id=1"); check "Tanpa header -> 401" 401 "$r" "$(head -c 100 /tmp/r.json)"
r=$(curl -s -o /tmp/r.json -w "%{http_code}" -H "x-user-id: 99" "$B/api/reviews?book_id=1"); check "User tidak ada -> 401" 401 "$r" "$(head -c 100 /tmp/r.json)"

echo "== UC-01 Membuat Review =="
r=$(curl -s -o /tmp/r.json -w "%{http_code}" -X POST -H "x-user-id: 1" -H "Content-Type: application/json" -d '{"book_id":2,"rating":5,"komentar":"Karya Pram yang luar biasa, penggambaran kolonialnya tajam sekali."}' "$B/api/reviews"); check "Buat review valid (rakha, buku 2)" 201 "$r" "$(head -c 100 /tmp/r.json)"
r=$(curl -s -o /tmp/r.json -w "%{http_code}" -X POST -H "x-user-id: 1" -H "Content-Type: application/json" -d '{"book_id":1,"rating":4,"komentar":"Coba review dobel untuk tes duplikat"}' "$B/api/reviews"); check "FR-02: duplikat -> 409" 409 "$r" "$(grep -o 'sudah pernah mereview[^"]*' /tmp/r.json)"
r=$(curl -s -o /tmp/r.json -w "%{http_code}" -X POST -H "x-user-id: 3" -H "Content-Type: application/json" -d '{"book_id":1,"rating":4,"komentar":"Siti coba review tanpa riwayat pinjam"}' "$B/api/reviews"); check "FR-02: tanpa riwayat -> 422" 422 "$r" "$(grep -o 'belum dapat mereview[^"]*' /tmp/r.json)"
r=$(curl -s -o /tmp/r.json -w "%{http_code}" -X POST -H "x-user-id: 1" -H "Content-Type: application/json" -d '{"book_id":3,"rating":4,"komentar":"Buku masih dipinjam, seharusnya tidak bisa direview"}' "$B/api/reviews"); check "FR-02: pinjam belum kembali -> 422" 422 "$r" "$(grep -o 'belum dapat mereview[^"]*' /tmp/r.json)"
r=$(curl -s -o /tmp/r.json -w "%{http_code}" -X POST -H "x-user-id: 1" -H "Content-Type: application/json" -d '{"book_id":2,"rating":9,"komentar":"pendek"}' "$B/api/reviews"); check "FR-01: rating & komentar invalid -> 400" 400 "$r" "$(head -c 100 /tmp/r.json)"
r=$(curl -s -o /tmp/r.json -w "%{http_code}" -X POST -H "x-user-id: 2" -H "Content-Type: application/json" -d '{"book_id":4,"rating":5,"komentar":"######################################################################"}' "$B/api/reviews"); check "FR-03: spam simbol -> 422" 422 "$r" "$(grep -o 'spam[^"]*' /tmp/r.json | head -1)"
r=$(curl -s -o /tmp/r.json -w "%{http_code}" -X POST -H "x-user-id: 1" -H "Content-Type: application/json" -d '{"book_id":2,"rating":4,"komentar":"Waaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaah bagus sekali"}' "$B/api/reviews"); check "FR-03: karakter berulang -> 422" 422 "$r" "$(grep -o 'berlebihan[^"]*' /tmp/r.json)"
r=$(curl -s -o /tmp/r.json -w "%{http_code}" -X POST -H "x-user-id: 2" -H "Content-Type: application/json" -d '{"book_id":4,"rating":5,"komentar":"Referensi wajib untuk programmer yang peduli kualitas kodenya."}' "$B/api/reviews"); check "Spam simbol lalu komentar normal -> 201" 201 "$r" "$(head -c 80 /tmp/r.json)"
r=$(curl -s -o /tmp/r.json -w "%{http_code}" -X POST -H "x-user-id: 4" -H "Content-Type: application/json" -d '{"book_id":1,"rating":5,"komentar":"Admin ikutan review padahal tidak boleh"}' "$B/api/reviews"); check "Admin membuat review -> 403" 403 "$r" "$(head -c 100 /tmp/r.json)"

echo "== UC-03 Mengubah Review =="
r=$(curl -s -o /tmp/r.json -w "%{http_code}" -X PUT -H "x-user-id: 1" -H "Content-Type: application/json" -d '{"rating":4,"komentar":"Setelah dipikir ulang, empat bintang lebih fair untuk buku ini."}' "$B/api/reviews/3"); check "Ubah review milik sendiri -> 200" 200 "$r" "$(grep -o 'berhasil diperbarui' /tmp/r.json)"
r=$(curl -s -o /tmp/r.json -w "%{http_code}" -X PUT -H "x-user-id: 2" -H "Content-Type: application/json" -d '{"rating":1,"komentar":"Coba ubah review orang lain ya hihi"}' "$B/api/reviews/3"); check "Ubah review orang lain -> 403" 403 "$r" "$(head -c 100 /tmp/r.json)"
r=$(curl -s -o /tmp/r.json -w "%{http_code}" -X PUT -H "x-user-id: 1" -H "Content-Type: application/json" -d '{"rating":0,"komentar":"x"}' "$B/api/reviews/999"); check "Ubah review tidak ada -> 404" 404 "$r" "$(head -c 100 /tmp/r.json)"
r=$(curl -s -o /tmp/r.json -w "%{http_code}" -X PUT -H "x-user-id: 4" -H "Content-Type: application/json" -d '{"rating":3,"komentar":"Admin boleh mengoreksi review via moderasi ya"}' "$B/api/reviews/3"); check "Admin mengubah (moderasi) -> 200" 200 "$r" "$(grep -o 'berhasil diperbarui' /tmp/r.json)"

echo "== UC-04 Menghapus Review =="
r=$(curl -s -o /tmp/r.json -w "%{http_code}" -X DELETE -H "x-user-id: 2" "$B/api/reviews/1"); check "Hapus review orang lain -> 403" 403 "$r" "$(head -c 100 /tmp/r.json)"
r=$(curl -s -o /tmp/r.json -w "%{http_code}" -X DELETE -H "x-user-id: 4" "$B/api/reviews/1"); check "Admin hapus review -> 200" 200 "$r" "$(grep -o 'berhasil dihapus' /tmp/r.json)"
r=$(curl -s -o /tmp/r.json -w "%{http_code}" -X DELETE -H "x-user-id: 1" "$B/api/reviews/999"); check "Hapus review tidak ada -> 404" 404 "$r" "$(head -c 100 /tmp/r.json)"
r=$(curl -s -o /tmp/r.json -w "%{http_code}" -X DELETE -H "x-user-id: 2" "$B/api/reviews/2"); check "Hapus review milik sendiri -> 200" 200 "$r" "$(grep -o 'berhasil dihapus' /tmp/r.json)"

echo ""
echo "HASIL: $pass passed, $fail failed"
