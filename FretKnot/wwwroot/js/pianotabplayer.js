/// <reference path="../lib/jquery/dist/jquery.js" />

/*
 * step: the horizontal position (i.e. the cursor) of the tab as the player search for notes
 * interval: the interval object created by setInterval function
 * isPaused: indicates if the player is paused or not
 * barTime: indicates how long it takes to complete each bar in the tablature
 * currentNoteIndex: index that counts what note is being played on a specific line
 * */

(function ($) {
    //Set variables for the notes and octaves.
    var octaves = [];
    var notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

    //Initialize the octaves and add audio for each note.
    $(function initializeOctaves() {
        for (var i = 1; i <= 7; i++) {
            $(notes).each(function (index, note) {
                var noteName = i + note.replace('#', 'sharp');
                octaves.push(noteName);
                //Sets the audio file to be used.
                var audio = $('<audio>')
                    .attr({
                        id: 'note' + noteName,
                        src: '../sounds/piano/' + noteName + '.ogg',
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
            this.createControlPanel();
            this.setupBarTime();
            this.formatPre();
        },

        //Initializes the variables that are used throughout the code. See top of document for references.
        initializePlayerVars: function() {
            var me = this;
            me.step = 0;
            me.interval = undefined;
            me.isPaused = false;
            me.barTime = 3000;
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
                .addClass('piano')
                .click(function () {
                    //Gets the inner html without spans and ready it for ASP.
                    var preData = me.el.innerText || me.el.textContent;
                    var myData = { preContent: preData };
                    //Sends the data to the controller.
                    $.ajax({
                        type: 'POST',
                        data: myData,
                        url: '/Convert/PreToPiano',
                        success: function (response) { me.el.textContent = response; },
                        error: function () { console.log("An error has occured!") }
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

            //Adds the buttons to the player.
            var divTabPlayerControls = $('<div>').addClass('tabPlayerControls');

            $(divTabPlayerControls).append($(aPlay));
            $(divTabPlayerControls).append($(aStop));
            $(divTabPlayerControls).append($(aConvert));
            $(divTabPlayerControls).append($(aDownload));
            $(divTabPlayerControls).append($(aDelete));

            $(divTabPlayerControls).append($(aPreMaximize));
            $(divTabPlayerControls).append($(aPreWindow));
            $(divTabPlayerControls).append($(aPreMinimize));

            var divTempo = $('<div>').addClass('barTime');
            $(divTempo).append($(lblTempo));
            $(divTempo).append($(ddlTempo));
            $(divTabPlayerControls).append($(divTempo));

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

            //GroupId is used to group each set of notes for playback.
            var groupId = 0;
            var lineIndex = 0;
            $(lines).each(function (index, line) {
                //If line contains '|' and '-'.
                if (line.includes('-') && line.includes('|')) {
                    //Replaces the notes with spans. Expression is the note value.
                    html += line.replace(/(?![EB])([a-gA-G])/g, function (expression) {
                        var noteVal = expression;
                        if (/(?![EB])([A-G])/.test(expression)) {
                            noteVal = expression.toUpperCase() + "sharp";
                        }
                        else {
                            noteVal = expression.toUpperCase();
                        }

                        //Sets the note name...
                        var noteName = 'note' + octaves[octaves.indexOf(line.charAt(0) + noteVal)];
                        //Returns a span with data for note playback.
                        return '<span class="note" title="' + noteName.replace('note', '').replace(/(?![EB]#)([A-G])([#b])?/, '') + '" string="' + lineIndex + '" group="' + groupId + '">' + expression + '</span>';
                    }) + '\n';
                    lineIndex++;
                }
                //If line doesn't contain any notes.
                else {
                    groupId++;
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
            
            //Creates an array of the lines.
            var lines = me.el.innerText.split('\n');
            //Creates an array for each group of notes, and one for each line of notes.
            var tabGroup = [];
            var groupNum = 0; 
            var tabLines = [];
            //Starts line at 0, goes through each line til the next non-note line is reached.
            var lineIndex = 0;
            $(lines).each(function (index, line) {
                if (line.includes('-') && line.includes('|')) {
                    //Sets the tab line for each string to the original text without spans???
                    tabLines[lineIndex] = { line: line.trim(), currentNoteIndex: 0 };
                    lineIndex++;
                }
                else {
                    tabGroup.push(tabLines);
                    tabLines = [];
                    lineIndex = 0;
                }
            });

            //Remove empty arrays.
            tabGroup = tabGroup.filter(function (el) {
                return el.length != 0;
            });            

            //Finds out how many characters exist in a single bar, and then calculates the interval time allocated for each step in the process.
            var checkStep = function () {
                $(tabGroup[groupNum]).each(function (index, tabLine) {
                        tabLine.line = tabLine.line.trim();
                        var fretValue = tabLine.line[step];
                        if (index == 0 && (fretValue == '|' || ('012345678'.indexOf(fretValue) >= 0))) {

                            var sub = tabLine.line.substring(step + 3);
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

                //For each line in the current tab group...
                $(tabGroup[groupNum]).each(function (index, tabLine) {
                    tabLine.line = tabLine.line.trim();

                    //The note to be played.
                    var fretValue = tabLine.line[step];

                    //If fretvalue is a music note.
                    if (/(?![EB])([a-gA-G])/g.test(fretValue)) {

                        

                        //Finds the span matching the current note. me.el == pre tag inner html.
                        var span = $(me.el).find('span.note[group = ' + groupNum + '][string=' + index + ']:eq(' + tabGroup[groupNum][index].currentNoteIndex + ')');
                        //Marks the note as played.
                        $(span).addClass('played');
                        //Gets the note value of the span.
                        fretValue = span.html();
                        if (/(?![EB])([A-G])/.test(fretValue)) {
                            fretValue = fretValue.toUpperCase() + "sharp";
                        }
                        else {
                            fretValue = fretValue.toUpperCase();
                        }
                        //Increments the note index of the current line.
                        tabGroup[groupNum][index].currentNoteIndex++;

                        console.log(groupNum + " tabindex: " + tabGroup[groupNum][index].currentNoteIndex + " fret: " + fretValue + " string: " + tabLine.line.charAt(0));

                        //The name of the note to be played.
                        var noteName = 'note' + octaves[octaves.indexOf(tabLine.line.charAt(0) + fretValue)];

                        me.play_multi_sound(noteName);
                    }
                });
                //Sets the step back to 0.
                if (step == tabGroup[groupNum][0].line.trim().length - 1) {
                            step = 0;
                }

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
                        }
                    }, me.barTime / me.BAR_LENGTH);
                //Move the player to the next tabGroup.
                if (step >= 2) {
                    groupNum++;
                    //If end of song is reached, stop music.
                    if (groupNum >= tabGroup.length) {
                        me.stop();
                    }
                }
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

        //This section resizes the player.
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

document.body.style.backgroundImage = "url('../img/piano.jpg')";
document.body.style.backgroundPosition = "left";
document.body.style.backgroundRepeat = "no-repeat";
document.body.style.backgroundSize = "auto 100%";
document.body.style.backgroundAttachment = "fixed";