' Legt einmalig die Verknuepfung "KI-Buero" auf dem Desktop und im Startmenue an.
Option Explicit
Dim sh, fso, dir, d, loc, lnk
Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
dir = fso.GetParentFolderName(WScript.ScriptFullName)
For Each loc In Array(sh.SpecialFolders("Desktop"), sh.SpecialFolders("Programs"))
  Set lnk = sh.CreateShortcut(loc & "\KI-Buero.lnk")
  lnk.TargetPath = "wscript.exe"
  lnk.Arguments = """" & dir & "\KI-Buero.vbs"""
  lnk.WorkingDirectory = dir
  lnk.Description = "KI-Buero starten"
  lnk.IconLocation = sh.ExpandEnvironmentStrings("%SystemRoot%") & "\System32\shell32.dll,13"
  lnk.Save
Next
MsgBox "Fertig. Auf dem Desktop und im Startmenue gibt es jetzt die Verknuepfung ""KI-Buero"". Doppelklick startet das Buero als App.", 64, "KI-Buero"
