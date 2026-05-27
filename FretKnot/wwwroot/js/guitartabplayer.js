/// <reference path="../lib/jquery/dist/jquery.js" />

/*
 * step: the horizontal position (i.e. the cursor) of the tab as the player search for notes
 * guitarStrings: contains information about the strings
 * interval: the interval object created by setInterval function
 * isPaused: indicates if the player is paused or not
 * barTime: indicates how long it takes to complete each bar in the tablature
 * isShowingTuning: indicates if the current configuration is tuning or bar time
 * octaveNoteIndex: property that indicates the position of each string inside the octaves array
 * currentNoteIndex: index that counts what note is being played on a specific line
 * */

(function ($) {
    //Set variables for the notes and octaves.
    var octaves = [];
    var notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

    //Initialize the octaves and add audio for each note.
    $(function initializeOctaves() {
        for (var i = 1; i <= 4; i++) {
            $(notes).each(function (index, note) {
                var noteName = i + note.replace('#', 'sharp');
                octaves.push(noteName);
                //Sets the audio file to be used.
                var audio = $('<audio>')
                    .attr({
                        id: 'note' + noteName,
                        src: '../sounds/guitar/' + noteName + '.ogg',
                        preload: 'auto'
                    });
                $('body').append(audio);
            });
        }
    });

    //Creates the tab player object.
    $.fn.setupTabPlayer = function () {
        return this.each(function (index, pre) {
            new TabPlayer({ index: index, pre: pre });
        });
    };

    var TabPlayer = function (params) {
        this.setup(params);
    };

    $.extend(TabPlayer.prototype, {
        el: undefined,
        BAR_LENGTH: 18,
        channel_max: 100,
        audiochannels: [],
        setup: function (params) {
            this.el = params.pre;
            this.initializePlayerVars();
            this.initializeAudioChannels();
            this.initializeGuitarStrings();
            this.createControlPanel();
            this.setupBarTime();
            this.setupTuning();
            this.formatPre();
        },

        //Initializes the variables that are used throughout the code. See top of document for references.
        initializePlayerVars: function() {
            var me = this;
            me.step = 0;
            me.guitarStrings = [{
                openString: 'e',
                currentNoteIndex: 0
            }, {
                openString: 'B',
                currentNoteIndex: 0
            }, {
                openString: 'G',
                currentNoteIndex: 0
            }, {
                openString: 'D',
                currentNoteIndex: 0
            }, {
                openString: 'A',
                currentNoteIndex: 0
            }, {
                openString: 'E',
                currentNoteIndex: 0
            }];
            me.interval = undefined;
            me.isPaused = false;
            me.barTime = 3000;
            me.isShowingTuning = true;
        },

        //Initializes the guitar strings. OctaveNoteIndex property indicates the position of each open string inside the octaves array.
        initializeGuitarStrings: function () {
            var me = this;
            me.guitarStrings[0].octaveNoteIndex = 28;
            me.guitarStrings[1].octaveNoteIndex = 23;
            me.guitarStrings[2].octaveNoteIndex = 19;
            me.guitarStrings[3].octaveNoteIndex = 14;
            me.guitarStrings[4].octaveNoteIndex = 9;
            me.guitarStrings[5].octaveNoteIndex = 4;
        },

        //Initializes the channels to play sound.
        initializeAudioChannels: function () {
			var me = this;
            for (var a = 0; a < me.channel_max; a++) {							// prepare the channels
                this.audiochannels[a] = [];
                this.audiochannels[a].channel = new Audio();					// create a new audio object
                this.audiochannels[a].finished = -1;							// expected end time for this channel
            }
        },

        //Create the controls for the player.
        createControlPanel: function () {
            //This section initializes the buttons, the buttons are added to the controller later.
            var me = this;
            var aPlay = $('<a title="Play/Pause">')
                .addClass('playerButton')
                .addClass('play')
                .click(function () {
                    me.pause();
                });
            
            var aStop = $('<a title="Stop">')
            .addClass('playerButton')
            .addClass('stop')
            .click(function () {
                me.stop();
            });

            var aConvert = $('<a title="Convert Tabs">')
                .addClass('playerButton')
                .addClass('guitar')
                .click(function () {
                    //Gets the inner html without spans and ready it for ASP.
                    var preData = me.el.innerText || me.el.textContent;
                    var myData = { preContent: preData };
                    //Sends the data to the controller.
                    $.ajax({
                        type: 'POST',
                        data: myData,
                        url: '/Convert/PreToGuitar',
                        success: function (response) { me.el.textContent = response; },
                        error: function (){ console.log("An error has occured!") }
                    });
                });

            var aDownload = $('<a title="Download">')
                .addClass('playerButton')
                .addClass('download')
                .click(function () {
                    //Saves file to download folder.
                    var elHtml = me.el.innerText || me.el.textContent;
                    var link = document.createElement('a');
                    var mimeType = 'text/html' || 'text/plain';
                    //Creates a unique filename by using the date/time.
                    var filename = 'tab' + new Date().getTime() + '.txt';

                    link.setAttribute('download', filename);
                    link.setAttribute('href', 'data:' + mimeType + ';charset=utf-8,' + encodeURIComponent(elHtml));
                    link.click(); 
                });

            var aDelete = $('<a title="Clear Tabs">')
                .addClass('playerButton')
                .addClass('clear')
                .click(function () {
                    me.el.textContent = '';
                });

            var aSettings = $('<a title="Settings">')
            .addClass('playerButton')
            .addClass('settings')
            .click(function () {
                me.settings();
            });

            var aPreMinimize = $('<a title="Minimize">')
            .addClass('playerButton')
            .addClass('minimize')
            .click(function () {
                me.resizeToMinimize();
            });

            var aPreWindow = $('<a title="Windowed">')
            .addClass('playerButton')
            .addClass('window')
            .click(function () {
                me.resizeToWindow();
            });

            var aPreMaximize = $('<a title="Maximize">')
            .addClass('playerButton')
            .addClass('maximize')
            .click(function () {
                me.resizeToMaximize();
            });

            //Creates the bar time label and duration options.
            var lblTempo = $('<span>').append('Bar duration (ms)');

            var ddlTempo = $('<select>').addClass('ddlTempo');
            for (var i = 500; i < 5000; i += 100) {
                var option = $('<option>').val(i).html(i);
                $(ddlTempo).append($(option));
            }

            //This section creates the tuning boxes.
            var lblTuning = $('<span>').append('Tuning');

            var ddlTuning1 = $('<select>').addClass('ddlTuning1');
            $(ddlTuning1).append('<option note="C" value="0">C</option>');
            $(ddlTuning1).append('<option note="C#" value="1">C#</option>');
            $(ddlTuning1).append('<option note="D" value="2">D</option>');
            $(ddlTuning1).append('<option note="D#" value="3">D#</option>');
            $(ddlTuning1).append('<option note="E" value="4" selected>E</option>');
            var ddlTuning2 = $('<select>').addClass('ddlTuning2');
            $(ddlTuning2).append('<option note="F" value="5">F</option>');
            $(ddlTuning2).append('<option note="F#" value="6">F#</option>');
            $(ddlTuning2).append('<option note="G" value="7">G</option>');
            $(ddlTuning2).append('<option note="G#" value="8">G#</option>');
            $(ddlTuning2).append('<option note="A" value="9" selected>A</option>');
            var ddlTuning3 = $('<select>').addClass('ddlTuning3');
            $(ddlTuning3).append('<option note="A#" value="10">A#</option>');
            $(ddlTuning3).append('<option note="B" value="11">B</option>');
            $(ddlTuning3).append('<option note="C" value="12">C</option>');
            $(ddlTuning3).append('<option note="C#" value="13">C#</option>');
            $(ddlTuning3).append('<option note="D" value="14" selected>D</option>');
            var ddlTuning4 = $('<select>').addClass('ddlTuning4');
            $(ddlTuning4).append('<option note="D#" value="15">D#</option>');
            $(ddlTuning4).append('<option note="E" value="16">E</option>');
            $(ddlTuning4).append('<option note="F#" value="17">F</option>');
            $(ddlTuning4).append('<option note="F" value="18">F#</option>');
            $(ddlTuning4).append('<option note="G" value="19" selected>G</option>');
            $(ddlTuning4).append('<option note="G#" value="20">G#</option>');
            $(ddlTuning4).append('<option note="A" value="21">A</option>');
            var ddlTuning5 = $('<select>').addClass('ddlTuning5');
            $(ddlTuning5).append('<option note="G" value="19">G</option>');
            $(ddlTuning5).append('<option note="G#" value="20">G#</option>');
            $(ddlTuning5).append('<option note="A" value="21">A</option>');
            $(ddlTuning5).append('<option note="A#" value="22">A#</option>');
            $(ddlTuning5).append('<option note="B" value="23" selected>B</option>');
            $(ddlTuning5).append('<option note="C" value="24">C</option>');
            $(ddlTuning5).append('<option note="C#" value="25">C#</option>');
            $(ddlTuning5).append('<option note="D" value="26">D</option>');
            var ddlTuning6 = $('<select>').addClass('ddlTuning6');
            $(ddlTuning6).append('<option note="C" value="24">C</option>');
            $(ddlTuning6).append('<option note="C#" value="25">C#</option>');
            $(ddlTuning6).append('<option note="D" value="26">D</option>');
            $(ddlTuning6).append('<option note="D#" value="27">D#</option>');
            $(ddlTuning6).append('<option note="E" value="28" selected>E</option>');

            //Adds the buttons to the player.
            var divTabPlayerControls = $('<div>').addClass('tabPlayerControls');

            $(divTabPlayerControls).append($(aPlay));
            $(divTabPlayerControls).append($(aStop));
            $(divTabPlayerControls).append($(aConvert));
            $(divTabPlayerControls).append($(aDownload));
            $(divTabPlayerControls).append($(aDelete));
            $(divTabPlayerControls).append($(aSettings));

            $(divTabPlayerControls).append($(aPreMaximize));
            $(divTabPlayerControls).append($(aPreWindow));
            $(divTabPlayerControls).append($(aPreMinimize));

            var divTempo = $('<div>').hide().addClass('barTime');
            $(divTempo).append($(lblTempo));
            $(divTempo).append($(ddlTempo));
            $(divTabPlayerControls).append($(divTempo));

            var divTuning = $('<div>').addClass('tuning');
            $(divTuning).append($(lblTuning));
            $(divTuning).append($(ddlTuning1));
            $(divTuning).append($(ddlTuning2));
            $(divTuning).append($(ddlTuning3));
            $(divTuning).append($(ddlTuning4));
            $(divTuning).append($(ddlTuning5));
            $(divTuning).append($(ddlTuning6));
            $(divTabPlayerControls).append($(divTuning));

            $(me.el).before($(divTabPlayerControls));
        },

        //Sets the bar time for the song. It is possible to predefine the bar time variable by just adding the 'barTime' attribute in the pre tag.
        setupBarTime: function() {
            var me = this;
            var barTime = $(me.el).attr('barTime');
            if (barTime) {
                me.barTime = barTime;
                var option = $('div.tabPlayerControls select.ddlTempo option[value=' + barTime + ']');
                if (option.length > 0) {
                    $(option).prop('selected', true);
                }
            }
        },

        //Sets the tuning for the song. It is possible to predefine the tuning variable by just adding the 'tuning' attribute in the pre tag.
        setupTuning: function () {
            var me = this;
            var tuning = $(me.el).attr('tuning');
            if (tuning) {
                var note = '';
                var stringIndex = 0;
                for (var i = tuning.length - 1; i >= 0; i--) {
                    note = tuning[i] + note;
                    var option = $('div.tabPlayerControls select.ddlTuning' + (6 - stringIndex) + ' option[note=' + note + ']');
                    if (option.length > 0) {
                        $(option).prop('selected', true);
                        note = '';
                        stringIndex++;
                    }
                }
            }
        },

        //Replaces the note numbers inside the tab with span tags that highlight the notes.
        formatPre: function () {
            //Gets the current player.
            var me = this;

            //Gets an array of the lines.
            //Note: the replace method is to make sure both newline types are caught and handled by the player,
            // this is necessary for any time the player runs after the initial setup.
            var lines = $(me.el).html().replace(/<br\s*[\/]?>/gi, '\n').split('\n');
            //A string to hold the formated text.
            var html = '';

            //LineIndex is used for the line position in each group of notes.
            var lineIndex = 0;
            $(lines).each(function (index, line) {
                //If line contains '|' and '-'.
                if (line.includes('-') && line.includes('|')) {
                    //Replaces the numbers with spans. Expression is the fret value.
                    html += line.replace(/\d+/g, function (expression) {
                        //Sets the note name...
                        var noteName = 'note' + octaves[parseInt(me.guitarStrings[lineIndex].octaveNoteIndex) + parseInt(expression)];
                        //Returns a span with data for note playback.
                        return '<span class="note" title="' + noteName.replace(/\d/, '').replace('note', '') + '" string="' + lineIndex + '">' + expression + '</span>';
                    }) + '\n';
                    lineIndex++;
                }
                //If line doesn't contain any notes.
                else {
                    lineIndex = 0;
                    html += line + '\n';
                }
            });
            //Sets the html inside the player to the formatted html.
            $(me.el).html(html);
        },

        //Plays the note.
        play_multi_sound: function (s) {
            var me = this;

            for (var a = 0; a < me.audiochannels.length; a++) {
                var thistime = new Date();
                //If channel is finished.
                if (me.audiochannels[a].finished < thistime.getTime()) {
                    if (document.getElementById(s)) {
                        me.audiochannels[a].finished = thistime.getTime() + document.getElementById(s).duration * 1000;
                        me.audiochannels[a].channel.src = document.getElementById(s).src;
                        me.audiochannels[a].channel.load();
                        //Lowers the guitar volume to be more in line with piano.
                        me.audiochannels[a].channel.volume = 0.2;
                        me.audiochannels[a].channel.play();
                        
                        break;
                    }
                }
            }
        },

        //Below notes are from the creator. This sections seems like it could use some refactoring.

        /*The play function is divided in some internal functions, that parse, organize, calculate which sounds 
         * correspond to each note value, and - obviously - tell the audio files to be played accordingly.
         * The checkStep function finds out how many characters exist in a single bar, and then calculates the interval time allocated for each step in the process.
         * The playStep function calculates the corresponding audio file and plays it.
         * The configureInterval controls the player's "heartbeat" and provides the tempo for the music.
         * */
        play: function () {
            var me = this;

            //Reformats the player for any changes that were made.
            me.el.innerText = me.el.innerText || me.el.textContent;
            this.formatPre();

            //Show pause icon.
            me.enablePauseButton();

            //Sets current note index for each string to 0 and set string tuning.
            $(me.guitarStrings).each(function (stringIndex) {
                var ddlTuning = $('div .ddlTuning' + (6 - stringIndex));
                me.guitarStrings[stringIndex].octaveNoteIndex = ddlTuning.val();
                me.guitarStrings[stringIndex].currentNoteIndex = 0;
            });

            //Creates an array of notes for each string.
            var lines = me.el.innerText.split('\n');
            var tabLines = ['', '', '', '', '', ''];
            var lineIndex = 0;
            $(lines).each(function (index, line) {
                if (line.includes('-') && line.includes('|')) {
                    tabLines[lineIndex] = tabLines[lineIndex] + line.trim().substring(1);
                    lineIndex++;
                }
                else {
                    lineIndex = 0;
                }
            });

            //Sets stepcount for the length of the song. Used to end playback.
            var stepCount = tabLines[0].trim().length;

            //Finds out how many characters exist in a single bar, and then calculates the interval time allocated for each step in the process.
            var checkStep = function () {
                $(tabLines).each(function (index, tabLine) {
                    tabLine = tabLine.trim();
                    var fretValue = tabLine[step];
                    if (index == 0 && (fretValue == '|' || ('EADGBe'.indexOf(fretValue) >= 0))) {

                        var sub = tabLine.substring(step + 3);
                        var barLength = sub.indexOf('|');
                        if (barLength > 0) {
                            step += 1;
                            configureInterval(barLength);
                        }
                    }
                });
            };

            //Finds the current note and plays it.
            var playStep = function () {
                var stepCharLength = 1;
                var stepHasDoubleDigitNote = false;

                //Checks if a note is a double digit fret.
                $(tabLines).each(function (index, tabLine) {
                    tabLine = tabLine.trim();
                    //If a number and tabline has 2 ints?
                    if (!isNaN(tabLine[step]) && !isNaN(tabLine[step + 1])) {
                        stepHasDoubleDigitNote = true;
                        return false;
                    }
                });

                //For each line of tabs...
                $(tabLines).each(function (index, tabLine) {
                    tabLine = tabLine.trim();

                    //Gets the note to be played.
                    var guitarString = me.guitarStrings[index];
                    var fretValue = '';
                    //If note is double digit fret then set fret value to that note.
                    if (stepHasDoubleDigitNote) {
                        fretValue = (tabLine[step] + '' + tabLine[step + 1]).replace('-', '');
                        stepCharLength = 2;
                    }
                    //Else set fret value to single digit note.
                    else {
                        fretValue = tabLine[step];
                    }

                    //If fret value is a number.
                    if (!isNaN(fretValue)) {
                        //Finds the span matching the current note. me.el == pre tag inner html.
                        var span = $(me.el).find('span.note[string=' + index + ']:eq(' + me.guitarStrings[index].currentNoteIndex + ')');
                        //Marks the note as played.
                        $(span).addClass('played').addClass(fretValue.length == 1 ? 'onedigit' : 'twodigits');
                        //Gets the note value of the span.
                        fretValue = parseInt(span.html());
                        me.guitarStrings[index].currentNoteIndex++;

                        //The name of the note to be played.
                        var noteName = 'note' + octaves[parseInt(guitarString.octaveNoteIndex) + parseInt(fretValue)];

                        me.play_multi_sound(noteName);
                    }
                });
                return stepCharLength;
            };

            //Sets the music tempo.
            var configureInterval = function () {
                if (me.interval)
                    clearInterval(me.interval);

                me.interval = setInterval(function () {
                    if (!me.isPaused) {
                        checkStep();
                        var stepCharLength = playStep();
                        step += stepCharLength;
                        //If end of song is reached, stop music.
                        if (step >= stepCount) {
                            me.stop();
                        }
                    }
                }, me.barTime / me.BAR_LENGTH);
            };
            var step = 0;

            configureInterval(me.BAR_LENGTH);
        },

        //Stop button functionality.
        stop: function () {
            var me = this;
            me.isPaused = false;
            me.step = 0;
            clearInterval(me.interval);
            me.enablePlayButton();

            //Removes the highlights from the notes that were played.
            $(me.el).find('span.note').removeClass('played');
            var ddlTempo = $('div.tabPlayerControls select.ddlTempo');
            me.barTime = $(ddlTempo).val();
        },

        //Pause button functionality.
        pause: function() {
            var me = this;
            me.enablePlayButton();
            //If there are no played notes then start from the beginning.
            if ($('.played').length == 0) {
                me.play();
            }
            //Else unpause the player.
            else {
                me.isPaused = !me.isPaused;
                //If playing, change icon to pause.
                if (!me.isPaused) {
                    me.enablePauseButton();
                }
            }
        },

        //Settings button functionality.
        settings: function() {
            var me = this;
            me.isShowingTuning = !me.isShowingTuning;

            var playerControls = $('div.tabPlayerControls');
            if (me.isShowingTuning) {
                $(playerControls).find('div.tuning').show();
                $(playerControls).find('div.barTime').hide();
            } else {
                $(playerControls).find('div.barTime').show();
                $(playerControls).find('div.tuning').hide();
            }
        },

        //This section changes the pause/play icon.
        enablePlayButton: function () {
            var playerControls = $('div.tabPlayerControls');
            //Changes pause button to play button.
            $(playerControls).find('.playerButton.pause').addClass('play');
            $(playerControls).find('.playerButton.play').removeClass('pause');
        },

        enablePauseButton: function () {
            var playerControls = $('div.tabPlayerControls');
            //Changes play button to pause button.
            $(playerControls).find('.playerButton.play').addClass('pause');
            $(playerControls).find('.playerButton.pause').removeClass('play');
        },

        //This section resizees the player.
        resizeToMinimize: function () {
            $('pre').removeClass('window').addClass('minimize');
        },

        resizeToWindow: function () {
            $('pre').removeClass('minimize').addClass('window');
        },

        resizeToMaximize: function () {
            $('pre').removeClass('minimize').removeClass('window');
        }
    });

}(jQuery));

//Initialize the player once the page has loaded.
$(function () {
    $('pre[lang=tabplayer]').setupTabPlayer();
});

document.body.style.backgroundImage = "url('../img/guitar.jpg')";
document.body.style.backgroundPosition = "right top";
document.body.style.backgroundRepeat = "no-repeat";
document.body.style.backgroundAttachment = "fixed";