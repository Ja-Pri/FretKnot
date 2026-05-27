using FretKnot.Models;
using Microsoft.AspNetCore.Mvc;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.RegularExpressions;
using System.Threading.Tasks;

namespace FretKnot.Controllers
{
    public class ConvertController : Controller
    {
        //Gets the guitar view.
        public IActionResult Guitar(Chord chord = null)
        {
            return View(chord);
        }
        
        //Convert notes to Guitar.
        public IActionResult ConvertGuitar(string n1, string n2, string n3, string n4, string n5, string n6)
        {
            ConvertToGuitar guitar = new ConvertToGuitar();

            Chord converted = new Chord();

            string[] chord = { n1, n2, n3, n4, n5, n6 };

            try
            {
                //Sends each note to the guitar.GetKey method.
                foreach (string c in chord.Where(c => c != null))
                {
                    //Spilts the letter and number from each textbox.
                    var regex = Regex.Match(c, @"(?![EB])([a-gA-G])(\d+)");
                    guitar.Letter = regex.Groups[1].Value; //The string letter
                    guitar.Number = int.Parse(regex.Groups[2].Value); //The fret number.

                    //Adds the returned note to the result.
                    converted.converted += c + " possible frets: " + guitar.GetFret(guitar.Letter, guitar.Number) + " ";
                    //Separate the possible notes.
                    converted.converted += ", ";
                }
            }
            catch
            {
                converted.converted = "There was an error converting the notes.";
            }
            return RedirectToAction($"Guitar", converted);
        }

        //Convert pre to Guitar.
        public IActionResult PreToGuitar(PreContent content)
        {
            //Used to determine where to place the next fret.
            int targetNumber = 10;

            //Splits the string by newline characters.
            string[] lines = content.preContent.Split(
            new[] { "\r\n", "\r", "\n" },
            StringSplitOptions.None
            );

            Chord converted = new Chord();
            converted.preContent = "";

            //Creates a new ConvertToPiano object.
            ConvertToGuitar guitar = new ConvertToGuitar();

            //Trys to convert each line from the player.
            try
            {
                //Converts each line from lines.
                foreach (string line in lines)
                {
                    if (line != String.Empty)
                    {
                        guitar.Number = int.Parse(line.First().ToString());     //The first char as int for the line in file.
                        string newText = line;                                  //Holds the converted line of text.

                        //Removes the guitar string from the line.
                        var regex = new Regex(line.First().ToString());
                        newText = regex.Replace(newText.ToString(), "");

                        //Get each digit in the line.
                        regex = new Regex(@"(?![EB])([a-gA-G])");
                        MatchCollection m = regex.Matches(newText.ToString());

                        //For each matched digit, replace the digit with the corresponding piano key.
                        foreach (Match s in m)
                        {
                            //Set the regex and letter values.
                            regex = new Regex(s.Value);
                            guitar.Letter = s.Value;

                            //Get the frets and split them by spaces.
                            var theFrets = guitar.GetFret(guitar.Letter, guitar.Number);
                            string[] note = theFrets.Split(" ");

                            note = note.Where(x => !string.IsNullOrEmpty(x)).ToArray();

                            List<int> frt = new List<int>();

                            foreach (string c in note)
                            {
                                //Should get the fret that is closest to previous fret.
                                //Spilts the letter and number from each textbox.
                                var reg = Regex.Match(c, @"([a-zA-Z\#]+)(\d+)");
                                frt.Add(int.Parse(reg.Groups[2].Value)); //The fret number.
                            }

                            //get index of note that is closest to previous note.
                            var check = frt.OrderBy(x => Math.Abs((long)x - targetNumber)).First();
                            int x = frt.IndexOf(check);

                            //Get the closest possible fret to the current location on fretboard.
                            string fret = note[x];
                            //Sets target number for the next fret.
                            targetNumber = check;

                            //Replace the text with the first possible fret conversion.
                            newText = regex.Replace(newText.ToString(), fret);
                        }

                        //Adds the converted line to the file.
                        converted.preContent += newText + "\r\n";
                    }
                    //Creates an empty line in the file.
                    else
                    {
                        converted.preContent += "\r\n";
                    }
                }
            }
            catch
            {
                converted.preContent = "Failed to convert the data.";
            }

            return Json(converted.preContent);
        }

        //Gets the piano view.
        public IActionResult Piano(Chord chord = null)
        {
            return View(chord);
        }

        //Convert notes to Piano.
        public IActionResult ConvertPiano(string n1, string n2, string n3, string n4, string n5, string n6)
        {
            ConvertToPiano piano = new ConvertToPiano();

            Chord converted = new Chord();

            string[] chord = { n1, n2, n3, n4, n5, n6 };

            try
            {
                //Sends each note to the guitar.GetKey method.
                foreach (string c in chord.Where(c => c != null))
                {
                    //Spilts the letter and number from each textbox.
                    var regex = Regex.Match(c, @"([a-zA-Z\#]+)(\d+)");
                    piano.Letter = regex.Groups[1].Value; //The string letter
                    piano.Number = int.Parse(regex.Groups[2].Value); //The fret number.

                    //Adds the returned note to the result.
                    converted.converted += (piano.GetKey(piano.Letter, piano.Number) + " ");                 
                }

                return RedirectToAction($"Piano", converted);
            }
            catch
            {
                converted.converted = "There was an error converting the notes.";

                return RedirectToAction($"Piano", converted);
            }
        }

        //Convert pre to Piano.
        public IActionResult PreToPiano(PreContent content)
        {
            //Splits the string by newline characters.
            string[] lines = content.preContent.Split(
            new[] { "\r\n", "\r", "\n" },
            StringSplitOptions.None
            );

            Chord converted = new Chord();
            converted.preContent = "";

            //Creates a new ConvertToPiano object.
            ConvertToPiano piano = new ConvertToPiano();

            //Trys to convert each line from the player.
            try
            {
                //Converts each line from lines.
                foreach (string line in lines)
                {
                    if (line != String.Empty)
                    {
                        piano.Letter = line.First().ToString(); //The first char for the line in file.
                        string newText = line;                  //Holds the converted line of text.

                        //Remove symbols that are used only for guitar.
                        var regex = new Regex(@"[hp\\/]");
                        newText = regex.Replace(newText.ToString(), "-");

                        //Get each digit in the line.
                        regex = new Regex(@"\d+");
                        MatchCollection m = regex.Matches(newText.ToString());

                        //For each matched digit, replace the digit with the corresponding piano key.
                        foreach (Match s in m)
                        {
                            regex = new Regex(s.Value);
                            piano.Number = int.Parse(s.Value);
                            newText = regex.Replace(newText.ToString(), piano.GetKey(piano.Letter, piano.Number));
                        }

                        //Removes the guitar string from the line.
                        regex = new Regex(line.First().ToString());
                        newText = regex.Replace(newText.ToString(), "");

                        //Adds the converted line to the file.
                        converted.preContent += newText + "\r\n";
                    }
                    //Creates an empty line in the file.
                    else
                    {
                        converted.preContent += "\r\n";
                    }
                }
            }
            catch
            {
                converted.preContent = "Failed to convert the data.";
            }

            return Json(converted.preContent);
        }
    }
}
