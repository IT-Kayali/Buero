' KI-Buero als App starten: kein schwarzes Fenster, kein Browser mit Adressleiste.
' Doppelklick genuegt. Beenden: im Buero oben "Verwaltung" > "Buero beenden".
Option Explicit
Dim sh, fso, dir, url, port, i, ok, txt, p
Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
dir = fso.GetParentFolderName(WScript.ScriptFullName)
sh.CurrentDirectory = dir
port = "4320"
url = "http://localhost:" & port

Function Fetch(u)
  On Error Resume Next
  Dim h: Set h = CreateObject("MSXML2.ServerXMLHTTP")
  h.setTimeouts 1500, 1500, 1500, 1500
  h.open "GET", u, False
  h.send
  If Err.Number <> 0 Then Fetch = "" : Err.Clear : Exit Function
  Fetch = h.responseText
End Function

Function AppPath(exe)
  Dim r
  On Error Resume Next
  r = sh.RegRead("HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\" & exe & "\")
  If Err.Number <> 0 Then Err.Clear : r = sh.RegRead("HKCU\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\" & exe & "\")
  If Err.Number <> 0 Then Err.Clear : r = ""
  AppPath = r
End Function

If sh.Run("cmd /c where node >nul 2>nul", 0, True) <> 0 Then
  MsgBox "Node.js fehlt. Bitte von https://nodejs.org installieren (LTS) und danach noch einmal starten.", 48, "KI-Buero"
  WScript.Quit 1
End If

txt = Fetch(url & "/api/state")
If txt = "" Then
  sh.Run "cmd /c set PORT=" & port & "&& node office\server.mjs > KI-Buero-log.txt 2>&1", 0, False
  ok = False
  For i = 1 To 24
    WScript.Sleep 500
    If InStr(Fetch(url & "/api/state"), "appVersion") > 0 Then ok = True : Exit For
  Next
  If Not ok Then
    Dim lg, ts, tx
    tx = "(keine Ausgabe)"
    If fso.FileExists(dir & "\KI-Buero-log.txt") Then
      Set lg = fso.OpenTextFile(dir & "\KI-Buero-log.txt", 1)
      If Not lg.AtEndOfStream Then tx = lg.ReadAll
      lg.Close
    End If
    If Len(tx) > 700 Then tx = Right(tx, 700)
    MsgBox "Der Buero-Server ist nicht gestartet. Grund:" & vbCrLf & vbCrLf & tx & vbCrLf & vbCrLf & "(Auch gespeichert in KI-Buero-log.txt)", 48, "KI-Buero"
    WScript.Quit 1
  End If
End If

' App-Fenster: Edge, sonst Chrome, sonst Standardbrowser
p = AppPath("msedge.exe")
If p = "" Then p = AppPath("chrome.exe")
If p <> "" Then
  sh.Run """" & p & """ --app=" & url & " --window-size=1500,950", 1, False
Else
  sh.Run url
End If
