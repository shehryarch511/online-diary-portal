$connString = "Server=DESKTOP-4B0B2G0\SQLEXPRESS;Database=OnlineDiaryDB;Trusted_Connection=True;TrustServerCertificate=True;"
$conn = New-Object System.Data.SqlClient.SqlConnection($connString)
$conn.Open()
$cmd = $conn.CreateCommand()
$cmd.CommandText = "SELECT id, date, [class], [type], subject, teacher, targetType, studentId, studentName, SUBSTRING(description, 1, 30) as descSnippet FROM Diary ORDER BY id DESC"
$adapter = New-Object System.Data.SqlClient.SqlDataAdapter($cmd)
$dt = New-Object System.Data.DataTable
$adapter.Fill($dt) | Out-Null
$dt | Format-Table -AutoSize | Out-String | Write-Output
$conn.Close()
