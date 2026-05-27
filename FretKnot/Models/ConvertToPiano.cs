using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace FretKnot.Models
{
    public class ConvertToPiano
    {
        private string[] notes = { "C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B" };
        private string letter;      //Holds the letters from user.
        private int number;         //Holds the numbers from user.

        //Constructor is empty.
        public ConvertToPiano()
        {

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
                if (value < 0 || value > 24) // validation
                {
                    throw new ArgumentOutOfRangeException(nameof(value),
                       value, $"{nameof(Number)} must be >= 0 and <= 24.\n");
                }

                number = value;
            }
        }

        //Finds the piano key that relates to the string and fret.
        public string GetKey(string let, int num)
        {
            //Gets the octave of the string.
            int octave;
            switch (let)
            {
                case "E":
                case "A":
                    octave = 2;
                    break;
                case "D":
                case "G":
                case "B":
                    octave = 3;
                    break;
                default:
                    octave = 4;
                    break;
            }

            //Gets the fret number, and the placement of the string in notes.
            int key = (num + Array.IndexOf(notes, let.ToUpper()) + 1);

            //Increases the octave while keys > 12.
            while (key > 12)
            {
                octave++;
                key -= 12;
            }

            //Returns the converted string.
            return notes[key - 1] + octave;
        }
    }
}
