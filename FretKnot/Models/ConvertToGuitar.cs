using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.RegularExpressions;
using System.Threading.Tasks;

namespace FretKnot.Models
{
    public class ConvertToGuitar
    {
        private string[] notes = { "C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B" };
        private string[] open = { "E", "A", "D", "G", "B", "e" };
        private string[] octaves;
        private string letter;                                      //Holds the letters from user.
        private int number;                                         //Holds the numbers from user.

        //Constructor.
        public ConvertToGuitar()
        {
            List<string> os = new List<string>();

            //Create a list of octaves to represent the guitar.
            for (var i = 2; i <= 5; i++)
            {
                foreach(string s in notes)
                {
                    os.Add(s + i);
                }
            }

            octaves = os.ToArray();
        }

        //Property that gets and sets the letter with validation.
        public string Letter
        {
            get
            {
                return letter;
            }
            set
            {
                if (notes.Contains(value.ToUpper()) == false) //Validation
                {
                    throw new ArgumentOutOfRangeException(nameof(value),
                       value, $"One or more keys are not a valid musical note.\n" +
                       $"Make sure you are placing letters before numbers.\n");
                }

                letter = value;
            }
        }

        //Property that gets and sets the number with validation.
        public int Number
        {
            get
            {
                return number;
            }
            set
            {
                if (value < 0 || value > 7) // validation
                {
                    throw new ArgumentOutOfRangeException(nameof(value),
                       value, $"{nameof(Number)} must be a valid piano octave.\n");
                }

                number = value;
            }
        }

        //Finds the string and fret that relates to the piano key.
        public string GetFret(string note, int oct)
        {
            //Changes notes to necessary format.
            if (Regex.IsMatch(note, @"(?![EB])([A-G])")) {
                note = note.ToUpper() + "#";
            }
            else
            {
                note = note.ToUpper();
            }

            //Sets the result.
            string result = "";

            var check = Array.IndexOf(notes, note);
            //Transpose the octave +/- while the note is out of range on guitar.
            int transpose = 0;
            while ((oct > 5 && check > 4) || oct > 6)
            {
                transpose += 1;
                oct -= 1;
            }
            while ((oct < 3 && check < 4) || oct < 2)
            {
                transpose -= 1;
                oct += 1;
            }

            int fret = Array.IndexOf(octaves, note + oct);

            foreach (var s in open)
            {
                //Set the octave for each string.
                switch (s)
                {
                    case "E":
                        fret = fret - transpose - 4;
                        break;
                    case "A":
                        fret = fret - transpose - 9;
                        break;
                    case "D":
                        fret = fret - transpose - 14;
                        break;
                    case "G":
                        fret = fret - transpose - 19;
                        break;
                    case "B":
                        fret = fret - transpose - 23;
                        break;
                    default:
                        fret = fret - transpose - 28;
                        break;
                }

                if(fret >= 0)
                {
                    result += s + fret + " ";
                }
            }

            return result;
        }
    }
}
