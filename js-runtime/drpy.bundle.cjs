"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e9) {
    throw mod = 0, e9;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to2, from, except, desc2) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key2 of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to2, key2) && key2 !== except)
        __defProp(to2, key2, { get: () => from[key2], enumerable: !(desc2 = __getOwnPropDesc(from, key2)) || desc2.enumerable });
  }
  return to2;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// vendor/crypto-js.js
var require_crypto_js = __commonJS({
  "vendor/crypto-js.js"(exports2, module2) {
    (function(root, factory) {
      if (typeof exports2 === "object") {
        module2.exports = exports2 = factory();
      } else if (typeof define === "function" && define.amd) {
        define([], factory);
      } else {
        globalThis.CryptoJS = factory();
      }
    })(exports2, function() {
      var CryptoJS2 = CryptoJS2 || (function(Math2, undefined2) {
        var crypto;
        if (typeof window !== "undefined" && window.crypto) {
          crypto = window.crypto;
        }
        if (typeof self !== "undefined" && self.crypto) {
          crypto = self.crypto;
        }
        if (typeof globalThis !== "undefined" && globalThis.crypto) {
          crypto = globalThis.crypto;
        }
        if (!crypto && typeof window !== "undefined" && window.msCrypto) {
          crypto = window.msCrypto;
        }
        if (!crypto && typeof global !== "undefined" && global.crypto) {
          crypto = global.crypto;
        }
        if (!crypto && typeof require === "function") {
          try {
            crypto = require("crypto");
          } catch (err) {
          }
        }
        var cryptoSecureRandomInt = function() {
          if (crypto) {
            if (typeof crypto.getRandomValues === "function") {
              try {
                return crypto.getRandomValues(new Uint32Array(1))[0];
              } catch (err) {
              }
            }
            if (typeof crypto.randomBytes === "function") {
              try {
                return crypto.randomBytes(4).readInt32LE();
              } catch (err) {
              }
            }
          }
          throw new Error("Native crypto module could not be used to get secure random number.");
        };
        var create = Object.create || /* @__PURE__ */ (function() {
          function F2() {
          }
          return function(obj) {
            var subtype;
            F2.prototype = obj;
            subtype = new F2();
            F2.prototype = null;
            return subtype;
          };
        })();
        var C2 = {};
        var C_lib = C2.lib = {};
        var Base = C_lib.Base = /* @__PURE__ */ (function() {
          return {
            /**
             * Creates a new object that inherits from this object.
             *
             * @param {Object} overrides Properties to copy into the new object.
             *
             * @return {Object} The new object.
             *
             * @static
             *
             * @example
             *
             *     var MyType = CryptoJS.lib.Base.extend({
             *         field: 'value',
             *
             *         method: function () {
             *         }
             *     });
             */
            extend: function(overrides) {
              var subtype = create(this);
              if (overrides) {
                subtype.mixIn(overrides);
              }
              if (!subtype.hasOwnProperty("init") || this.init === subtype.init) {
                subtype.init = function() {
                  subtype.$super.init.apply(this, arguments);
                };
              }
              subtype.init.prototype = subtype;
              subtype.$super = this;
              return subtype;
            },
            /**
             * Extends this object and runs the init method.
             * Arguments to create() will be passed to init().
             *
             * @return {Object} The new object.
             *
             * @static
             *
             * @example
             *
             *     var instance = MyType.create();
             */
            create: function() {
              var instance = this.extend();
              instance.init.apply(instance, arguments);
              return instance;
            },
            /**
             * Initializes a newly created object.
             * Override this method to add some logic when your objects are created.
             *
             * @example
             *
             *     var MyType = CryptoJS.lib.Base.extend({
             *         init: function () {
             *             // ...
             *         }
             *     });
             */
            init: function() {
            },
            /**
             * Copies properties into this object.
             *
             * @param {Object} properties The properties to mix in.
             *
             * @example
             *
             *     MyType.mixIn({
             *         field: 'value'
             *     });
             */
            mixIn: function(properties) {
              for (var propertyName in properties) {
                if (properties.hasOwnProperty(propertyName)) {
                  this[propertyName] = properties[propertyName];
                }
              }
              if (properties.hasOwnProperty("toString")) {
                this.toString = properties.toString;
              }
            },
            /**
             * Creates a copy of this object.
             *
             * @return {Object} The clone.
             *
             * @example
             *
             *     var clone = instance.clone();
             */
            clone: function() {
              return this.init.prototype.extend(this);
            }
          };
        })();
        var WordArray = C_lib.WordArray = Base.extend({
          /**
           * Initializes a newly created word array.
           *
           * @param {Array} words (Optional) An array of 32-bit words.
           * @param {number} sigBytes (Optional) The number of significant bytes in the words.
           *
           * @example
           *
           *     var wordArray = CryptoJS.lib.WordArray.create();
           *     var wordArray = CryptoJS.lib.WordArray.create([0x00010203, 0x04050607]);
           *     var wordArray = CryptoJS.lib.WordArray.create([0x00010203, 0x04050607], 6);
           */
          init: function(words, sigBytes) {
            words = this.words = words || [];
            if (sigBytes != undefined2) {
              this.sigBytes = sigBytes;
            } else {
              this.sigBytes = words.length * 4;
            }
          },
          /**
           * Converts this word array to a string.
           *
           * @param {Encoder} encoder (Optional) The encoding strategy to use. Default: CryptoJS.enc.Hex
           *
           * @return {string} The stringified word array.
           *
           * @example
           *
           *     var string = wordArray + '';
           *     var string = wordArray.toString();
           *     var string = wordArray.toString(CryptoJS.enc.Utf8);
           */
          toString: function(encoder) {
            return (encoder || Hex).stringify(this);
          },
          /**
           * Concatenates a word array to this word array.
           *
           * @param {WordArray} wordArray The word array to append.
           *
           * @return {WordArray} This word array.
           *
           * @example
           *
           *     wordArray1.concat(wordArray2);
           */
          concat: function(wordArray) {
            var thisWords = this.words;
            var thatWords = wordArray.words;
            var thisSigBytes = this.sigBytes;
            var thatSigBytes = wordArray.sigBytes;
            this.clamp();
            if (thisSigBytes % 4) {
              for (var i2 = 0; i2 < thatSigBytes; i2++) {
                var thatByte = thatWords[i2 >>> 2] >>> 24 - i2 % 4 * 8 & 255;
                thisWords[thisSigBytes + i2 >>> 2] |= thatByte << 24 - (thisSigBytes + i2) % 4 * 8;
              }
            } else {
              for (var j2 = 0; j2 < thatSigBytes; j2 += 4) {
                thisWords[thisSigBytes + j2 >>> 2] = thatWords[j2 >>> 2];
              }
            }
            this.sigBytes += thatSigBytes;
            return this;
          },
          /**
           * Removes insignificant bits.
           *
           * @example
           *
           *     wordArray.clamp();
           */
          clamp: function() {
            var words = this.words;
            var sigBytes = this.sigBytes;
            words[sigBytes >>> 2] &= 4294967295 << 32 - sigBytes % 4 * 8;
            words.length = Math2.ceil(sigBytes / 4);
          },
          /**
           * Creates a copy of this word array.
           *
           * @return {WordArray} The clone.
           *
           * @example
           *
           *     var clone = wordArray.clone();
           */
          clone: function() {
            var clone = Base.clone.call(this);
            clone.words = this.words.slice(0);
            return clone;
          },
          /**
           * Creates a word array filled with random bytes.
           *
           * @param {number} nBytes The number of random bytes to generate.
           *
           * @return {WordArray} The random word array.
           *
           * @static
           *
           * @example
           *
           *     var wordArray = CryptoJS.lib.WordArray.random(16);
           */
          random: function(nBytes) {
            var words = [];
            for (var i2 = 0; i2 < nBytes; i2 += 4) {
              words.push(cryptoSecureRandomInt());
            }
            return new WordArray.init(words, nBytes);
          }
        });
        var C_enc = C2.enc = {};
        var Hex = C_enc.Hex = {
          /**
           * Converts a word array to a hex string.
           *
           * @param {WordArray} wordArray The word array.
           *
           * @return {string} The hex string.
           *
           * @static
           *
           * @example
           *
           *     var hexString = CryptoJS.enc.Hex.stringify(wordArray);
           */
          stringify: function(wordArray) {
            var words = wordArray.words;
            var sigBytes = wordArray.sigBytes;
            var hexChars = [];
            for (var i2 = 0; i2 < sigBytes; i2++) {
              var bite = words[i2 >>> 2] >>> 24 - i2 % 4 * 8 & 255;
              hexChars.push((bite >>> 4).toString(16));
              hexChars.push((bite & 15).toString(16));
            }
            return hexChars.join("");
          },
          /**
           * Converts a hex string to a word array.
           *
           * @param {string} hexStr The hex string.
           *
           * @return {WordArray} The word array.
           *
           * @static
           *
           * @example
           *
           *     var wordArray = CryptoJS.enc.Hex.parse(hexString);
           */
          parse: function(hexStr) {
            var hexStrLength = hexStr.length;
            var words = [];
            for (var i2 = 0; i2 < hexStrLength; i2 += 2) {
              words[i2 >>> 3] |= parseInt(hexStr.substr(i2, 2), 16) << 24 - i2 % 8 * 4;
            }
            return new WordArray.init(words, hexStrLength / 2);
          }
        };
        var Latin1 = C_enc.Latin1 = {
          /**
           * Converts a word array to a Latin1 string.
           *
           * @param {WordArray} wordArray The word array.
           *
           * @return {string} The Latin1 string.
           *
           * @static
           *
           * @example
           *
           *     var latin1String = CryptoJS.enc.Latin1.stringify(wordArray);
           */
          stringify: function(wordArray) {
            var words = wordArray.words;
            var sigBytes = wordArray.sigBytes;
            var latin1Chars = [];
            for (var i2 = 0; i2 < sigBytes; i2++) {
              var bite = words[i2 >>> 2] >>> 24 - i2 % 4 * 8 & 255;
              latin1Chars.push(String.fromCharCode(bite));
            }
            return latin1Chars.join("");
          },
          /**
           * Converts a Latin1 string to a word array.
           *
           * @param {string} latin1Str The Latin1 string.
           *
           * @return {WordArray} The word array.
           *
           * @static
           *
           * @example
           *
           *     var wordArray = CryptoJS.enc.Latin1.parse(latin1String);
           */
          parse: function(latin1Str) {
            var latin1StrLength = latin1Str.length;
            var words = [];
            for (var i2 = 0; i2 < latin1StrLength; i2++) {
              words[i2 >>> 2] |= (latin1Str.charCodeAt(i2) & 255) << 24 - i2 % 4 * 8;
            }
            return new WordArray.init(words, latin1StrLength);
          }
        };
        var Utf8 = C_enc.Utf8 = {
          /**
           * Converts a word array to a UTF-8 string.
           *
           * @param {WordArray} wordArray The word array.
           *
           * @return {string} The UTF-8 string.
           *
           * @static
           *
           * @example
           *
           *     var utf8String = CryptoJS.enc.Utf8.stringify(wordArray);
           */
          stringify: function(wordArray) {
            try {
              return decodeURIComponent(escape(Latin1.stringify(wordArray)));
            } catch (e9) {
              throw new Error("Malformed UTF-8 data");
            }
          },
          /**
           * Converts a UTF-8 string to a word array.
           *
           * @param {string} utf8Str The UTF-8 string.
           *
           * @return {WordArray} The word array.
           *
           * @static
           *
           * @example
           *
           *     var wordArray = CryptoJS.enc.Utf8.parse(utf8String);
           */
          parse: function(utf8Str) {
            return Latin1.parse(unescape(encodeURIComponent(utf8Str)));
          }
        };
        var BufferedBlockAlgorithm = C_lib.BufferedBlockAlgorithm = Base.extend({
          /**
           * Resets this block algorithm's data buffer to its initial state.
           *
           * @example
           *
           *     bufferedBlockAlgorithm.reset();
           */
          reset: function() {
            this._data = new WordArray.init();
            this._nDataBytes = 0;
          },
          /**
           * Adds new data to this block algorithm's buffer.
           *
           * @param {WordArray|string} data The data to append. Strings are converted to a WordArray using UTF-8.
           *
           * @example
           *
           *     bufferedBlockAlgorithm._append('data');
           *     bufferedBlockAlgorithm._append(wordArray);
           */
          _append: function(data) {
            if (typeof data == "string") {
              data = Utf8.parse(data);
            }
            this._data.concat(data);
            this._nDataBytes += data.sigBytes;
          },
          /**
           * Processes available data blocks.
           *
           * This method invokes _doProcessBlock(offset), which must be implemented by a concrete subtype.
           *
           * @param {boolean} doFlush Whether all blocks and partial blocks should be processed.
           *
           * @return {WordArray} The processed data.
           *
           * @example
           *
           *     var processedData = bufferedBlockAlgorithm._process();
           *     var processedData = bufferedBlockAlgorithm._process(!!'flush');
           */
          _process: function(doFlush) {
            var processedWords;
            var data = this._data;
            var dataWords = data.words;
            var dataSigBytes = data.sigBytes;
            var blockSize = this.blockSize;
            var blockSizeBytes = blockSize * 4;
            var nBlocksReady = dataSigBytes / blockSizeBytes;
            if (doFlush) {
              nBlocksReady = Math2.ceil(nBlocksReady);
            } else {
              nBlocksReady = Math2.max((nBlocksReady | 0) - this._minBufferSize, 0);
            }
            var nWordsReady = nBlocksReady * blockSize;
            var nBytesReady = Math2.min(nWordsReady * 4, dataSigBytes);
            if (nWordsReady) {
              for (var offset = 0; offset < nWordsReady; offset += blockSize) {
                this._doProcessBlock(dataWords, offset);
              }
              processedWords = dataWords.splice(0, nWordsReady);
              data.sigBytes -= nBytesReady;
            }
            return new WordArray.init(processedWords, nBytesReady);
          },
          /**
           * Creates a copy of this object.
           *
           * @return {Object} The clone.
           *
           * @example
           *
           *     var clone = bufferedBlockAlgorithm.clone();
           */
          clone: function() {
            var clone = Base.clone.call(this);
            clone._data = this._data.clone();
            return clone;
          },
          _minBufferSize: 0
        });
        var Hasher = C_lib.Hasher = BufferedBlockAlgorithm.extend({
          /**
           * Configuration options.
           */
          cfg: Base.extend(),
          /**
           * Initializes a newly created hasher.
           *
           * @param {Object} cfg (Optional) The configuration options to use for this hash computation.
           *
           * @example
           *
           *     var hasher = CryptoJS.algo.SHA256.create();
           */
          init: function(cfg) {
            this.cfg = this.cfg.extend(cfg);
            this.reset();
          },
          /**
           * Resets this hasher to its initial state.
           *
           * @example
           *
           *     hasher.reset();
           */
          reset: function() {
            BufferedBlockAlgorithm.reset.call(this);
            this._doReset();
          },
          /**
           * Updates this hasher with a message.
           *
           * @param {WordArray|string} messageUpdate The message to append.
           *
           * @return {Hasher} This hasher.
           *
           * @example
           *
           *     hasher.update('message');
           *     hasher.update(wordArray);
           */
          update: function(messageUpdate) {
            this._append(messageUpdate);
            this._process();
            return this;
          },
          /**
           * Finalizes the hash computation.
           * Note that the finalize operation is effectively a destructive, read-once operation.
           *
           * @param {WordArray|string} messageUpdate (Optional) A final message update.
           *
           * @return {WordArray} The hash.
           *
           * @example
           *
           *     var hash = hasher.finalize();
           *     var hash = hasher.finalize('message');
           *     var hash = hasher.finalize(wordArray);
           */
          finalize: function(messageUpdate) {
            if (messageUpdate) {
              this._append(messageUpdate);
            }
            var hash = this._doFinalize();
            return hash;
          },
          blockSize: 512 / 32,
          /**
           * Creates a shortcut function to a hasher's object interface.
           *
           * @param {Hasher} hasher The hasher to create a helper for.
           *
           * @return {Function} The shortcut function.
           *
           * @static
           *
           * @example
           *
           *     var SHA256 = CryptoJS.lib.Hasher._createHelper(CryptoJS.algo.SHA256);
           */
          _createHelper: function(hasher) {
            return function(message, cfg) {
              return new hasher.init(cfg).finalize(message);
            };
          },
          /**
           * Creates a shortcut function to the HMAC's object interface.
           *
           * @param {Hasher} hasher The hasher to use in this HMAC helper.
           *
           * @return {Function} The shortcut function.
           *
           * @static
           *
           * @example
           *
           *     var HmacSHA256 = CryptoJS.lib.Hasher._createHmacHelper(CryptoJS.algo.SHA256);
           */
          _createHmacHelper: function(hasher) {
            return function(message, key2) {
              return new C_algo.HMAC.init(hasher, key2).finalize(message);
            };
          }
        });
        var C_algo = C2.algo = {};
        return C2;
      })(Math);
      (function(undefined2) {
        var C2 = CryptoJS2;
        var C_lib = C2.lib;
        var Base = C_lib.Base;
        var X32WordArray = C_lib.WordArray;
        var C_x64 = C2.x64 = {};
        var X64Word = C_x64.Word = Base.extend({
          /**
           * Initializes a newly created 64-bit word.
           *
           * @param {number} high The high 32 bits.
           * @param {number} low The low 32 bits.
           *
           * @example
           *
           *     var x64Word = CryptoJS.x64.Word.create(0x00010203, 0x04050607);
           */
          init: function(high, low) {
            this.high = high;
            this.low = low;
          }
          /**
           * Bitwise NOTs this word.
           *
           * @return {X64Word} A new x64-Word object after negating.
           *
           * @example
           *
           *     var negated = x64Word.not();
           */
          // not: function () {
          // var high = ~this.high;
          // var low = ~this.low;
          // return X64Word.create(high, low);
          // },
          /**
           * Bitwise ANDs this word with the passed word.
           *
           * @param {X64Word} word The x64-Word to AND with this word.
           *
           * @return {X64Word} A new x64-Word object after ANDing.
           *
           * @example
           *
           *     var anded = x64Word.and(anotherX64Word);
           */
          // and: function (word) {
          // var high = this.high & word.high;
          // var low = this.low & word.low;
          // return X64Word.create(high, low);
          // },
          /**
           * Bitwise ORs this word with the passed word.
           *
           * @param {X64Word} word The x64-Word to OR with this word.
           *
           * @return {X64Word} A new x64-Word object after ORing.
           *
           * @example
           *
           *     var ored = x64Word.or(anotherX64Word);
           */
          // or: function (word) {
          // var high = this.high | word.high;
          // var low = this.low | word.low;
          // return X64Word.create(high, low);
          // },
          /**
           * Bitwise XORs this word with the passed word.
           *
           * @param {X64Word} word The x64-Word to XOR with this word.
           *
           * @return {X64Word} A new x64-Word object after XORing.
           *
           * @example
           *
           *     var xored = x64Word.xor(anotherX64Word);
           */
          // xor: function (word) {
          // var high = this.high ^ word.high;
          // var low = this.low ^ word.low;
          // return X64Word.create(high, low);
          // },
          /**
           * Shifts this word n bits to the left.
           *
           * @param {number} n The number of bits to shift.
           *
           * @return {X64Word} A new x64-Word object after shifting.
           *
           * @example
           *
           *     var shifted = x64Word.shiftL(25);
           */
          // shiftL: function (n) {
          // if (n < 32) {
          // var high = (this.high << n) | (this.low >>> (32 - n));
          // var low = this.low << n;
          // } else {
          // var high = this.low << (n - 32);
          // var low = 0;
          // }
          // return X64Word.create(high, low);
          // },
          /**
           * Shifts this word n bits to the right.
           *
           * @param {number} n The number of bits to shift.
           *
           * @return {X64Word} A new x64-Word object after shifting.
           *
           * @example
           *
           *     var shifted = x64Word.shiftR(7);
           */
          // shiftR: function (n) {
          // if (n < 32) {
          // var low = (this.low >>> n) | (this.high << (32 - n));
          // var high = this.high >>> n;
          // } else {
          // var low = this.high >>> (n - 32);
          // var high = 0;
          // }
          // return X64Word.create(high, low);
          // },
          /**
           * Rotates this word n bits to the left.
           *
           * @param {number} n The number of bits to rotate.
           *
           * @return {X64Word} A new x64-Word object after rotating.
           *
           * @example
           *
           *     var rotated = x64Word.rotL(25);
           */
          // rotL: function (n) {
          // return this.shiftL(n).or(this.shiftR(64 - n));
          // },
          /**
           * Rotates this word n bits to the right.
           *
           * @param {number} n The number of bits to rotate.
           *
           * @return {X64Word} A new x64-Word object after rotating.
           *
           * @example
           *
           *     var rotated = x64Word.rotR(7);
           */
          // rotR: function (n) {
          // return this.shiftR(n).or(this.shiftL(64 - n));
          // },
          /**
           * Adds this word with the passed word.
           *
           * @param {X64Word} word The x64-Word to add with this word.
           *
           * @return {X64Word} A new x64-Word object after adding.
           *
           * @example
           *
           *     var added = x64Word.add(anotherX64Word);
           */
          // add: function (word) {
          // var low = (this.low + word.low) | 0;
          // var carry = (low >>> 0) < (this.low >>> 0) ? 1 : 0;
          // var high = (this.high + word.high + carry) | 0;
          // return X64Word.create(high, low);
          // }
        });
        var X64WordArray = C_x64.WordArray = Base.extend({
          /**
           * Initializes a newly created word array.
           *
           * @param {Array} words (Optional) An array of CryptoJS.x64.Word objects.
           * @param {number} sigBytes (Optional) The number of significant bytes in the words.
           *
           * @example
           *
           *     var wordArray = CryptoJS.x64.WordArray.create();
           *
           *     var wordArray = CryptoJS.x64.WordArray.create([
           *         CryptoJS.x64.Word.create(0x00010203, 0x04050607),
           *         CryptoJS.x64.Word.create(0x18191a1b, 0x1c1d1e1f)
           *     ]);
           *
           *     var wordArray = CryptoJS.x64.WordArray.create([
           *         CryptoJS.x64.Word.create(0x00010203, 0x04050607),
           *         CryptoJS.x64.Word.create(0x18191a1b, 0x1c1d1e1f)
           *     ], 10);
           */
          init: function(words, sigBytes) {
            words = this.words = words || [];
            if (sigBytes != undefined2) {
              this.sigBytes = sigBytes;
            } else {
              this.sigBytes = words.length * 8;
            }
          },
          /**
           * Converts this 64-bit word array to a 32-bit word array.
           *
           * @return {CryptoJS.lib.WordArray} This word array's data as a 32-bit word array.
           *
           * @example
           *
           *     var x32WordArray = x64WordArray.toX32();
           */
          toX32: function() {
            var x64Words = this.words;
            var x64WordsLength = x64Words.length;
            var x32Words = [];
            for (var i2 = 0; i2 < x64WordsLength; i2++) {
              var x64Word = x64Words[i2];
              x32Words.push(x64Word.high);
              x32Words.push(x64Word.low);
            }
            return X32WordArray.create(x32Words, this.sigBytes);
          },
          /**
           * Creates a copy of this word array.
           *
           * @return {X64WordArray} The clone.
           *
           * @example
           *
           *     var clone = x64WordArray.clone();
           */
          clone: function() {
            var clone = Base.clone.call(this);
            var words = clone.words = this.words.slice(0);
            var wordsLength = words.length;
            for (var i2 = 0; i2 < wordsLength; i2++) {
              words[i2] = words[i2].clone();
            }
            return clone;
          }
        });
      })();
      (function() {
        if (typeof ArrayBuffer != "function") {
          return;
        }
        var C2 = CryptoJS2;
        var C_lib = C2.lib;
        var WordArray = C_lib.WordArray;
        var superInit = WordArray.init;
        var subInit = WordArray.init = function(typedArray) {
          if (typedArray instanceof ArrayBuffer) {
            typedArray = new Uint8Array(typedArray);
          }
          if (typedArray instanceof Int8Array || typeof Uint8ClampedArray !== "undefined" && typedArray instanceof Uint8ClampedArray || typedArray instanceof Int16Array || typedArray instanceof Uint16Array || typedArray instanceof Int32Array || typedArray instanceof Uint32Array || typedArray instanceof Float32Array || typedArray instanceof Float64Array) {
            typedArray = new Uint8Array(typedArray.buffer, typedArray.byteOffset, typedArray.byteLength);
          }
          if (typedArray instanceof Uint8Array) {
            var typedArrayByteLength = typedArray.byteLength;
            var words = [];
            for (var i2 = 0; i2 < typedArrayByteLength; i2++) {
              words[i2 >>> 2] |= typedArray[i2] << 24 - i2 % 4 * 8;
            }
            superInit.call(this, words, typedArrayByteLength);
          } else {
            superInit.apply(this, arguments);
          }
        };
        subInit.prototype = WordArray;
      })();
      (function() {
        var C2 = CryptoJS2;
        var C_lib = C2.lib;
        var WordArray = C_lib.WordArray;
        var C_enc = C2.enc;
        var Utf16BE = C_enc.Utf16 = C_enc.Utf16BE = {
          /**
           * Converts a word array to a UTF-16 BE string.
           *
           * @param {WordArray} wordArray The word array.
           *
           * @return {string} The UTF-16 BE string.
           *
           * @static
           *
           * @example
           *
           *     var utf16String = CryptoJS.enc.Utf16.stringify(wordArray);
           */
          stringify: function(wordArray) {
            var words = wordArray.words;
            var sigBytes = wordArray.sigBytes;
            var utf16Chars = [];
            for (var i2 = 0; i2 < sigBytes; i2 += 2) {
              var codePoint = words[i2 >>> 2] >>> 16 - i2 % 4 * 8 & 65535;
              utf16Chars.push(String.fromCharCode(codePoint));
            }
            return utf16Chars.join("");
          },
          /**
           * Converts a UTF-16 BE string to a word array.
           *
           * @param {string} utf16Str The UTF-16 BE string.
           *
           * @return {WordArray} The word array.
           *
           * @static
           *
           * @example
           *
           *     var wordArray = CryptoJS.enc.Utf16.parse(utf16String);
           */
          parse: function(utf16Str) {
            var utf16StrLength = utf16Str.length;
            var words = [];
            for (var i2 = 0; i2 < utf16StrLength; i2++) {
              words[i2 >>> 1] |= utf16Str.charCodeAt(i2) << 16 - i2 % 2 * 16;
            }
            return WordArray.create(words, utf16StrLength * 2);
          }
        };
        C_enc.Utf16LE = {
          /**
           * Converts a word array to a UTF-16 LE string.
           *
           * @param {WordArray} wordArray The word array.
           *
           * @return {string} The UTF-16 LE string.
           *
           * @static
           *
           * @example
           *
           *     var utf16Str = CryptoJS.enc.Utf16LE.stringify(wordArray);
           */
          stringify: function(wordArray) {
            var words = wordArray.words;
            var sigBytes = wordArray.sigBytes;
            var utf16Chars = [];
            for (var i2 = 0; i2 < sigBytes; i2 += 2) {
              var codePoint = swapEndian(words[i2 >>> 2] >>> 16 - i2 % 4 * 8 & 65535);
              utf16Chars.push(String.fromCharCode(codePoint));
            }
            return utf16Chars.join("");
          },
          /**
           * Converts a UTF-16 LE string to a word array.
           *
           * @param {string} utf16Str The UTF-16 LE string.
           *
           * @return {WordArray} The word array.
           *
           * @static
           *
           * @example
           *
           *     var wordArray = CryptoJS.enc.Utf16LE.parse(utf16Str);
           */
          parse: function(utf16Str) {
            var utf16StrLength = utf16Str.length;
            var words = [];
            for (var i2 = 0; i2 < utf16StrLength; i2++) {
              words[i2 >>> 1] |= swapEndian(utf16Str.charCodeAt(i2) << 16 - i2 % 2 * 16);
            }
            return WordArray.create(words, utf16StrLength * 2);
          }
        };
        function swapEndian(word) {
          return word << 8 & 4278255360 | word >>> 8 & 16711935;
        }
      })();
      (function() {
        var C2 = CryptoJS2;
        var C_lib = C2.lib;
        var WordArray = C_lib.WordArray;
        var C_enc = C2.enc;
        var Base64 = C_enc.Base64 = {
          /**
           * Converts a word array to a Base64 string.
           *
           * @param {WordArray} wordArray The word array.
           *
           * @return {string} The Base64 string.
           *
           * @static
           *
           * @example
           *
           *     var base64String = CryptoJS.enc.Base64.stringify(wordArray);
           */
          stringify: function(wordArray) {
            var words = wordArray.words;
            var sigBytes = wordArray.sigBytes;
            var map = this._map;
            wordArray.clamp();
            var base64Chars = [];
            for (var i2 = 0; i2 < sigBytes; i2 += 3) {
              var byte1 = words[i2 >>> 2] >>> 24 - i2 % 4 * 8 & 255;
              var byte2 = words[i2 + 1 >>> 2] >>> 24 - (i2 + 1) % 4 * 8 & 255;
              var byte3 = words[i2 + 2 >>> 2] >>> 24 - (i2 + 2) % 4 * 8 & 255;
              var triplet = byte1 << 16 | byte2 << 8 | byte3;
              for (var j2 = 0; j2 < 4 && i2 + j2 * 0.75 < sigBytes; j2++) {
                base64Chars.push(map.charAt(triplet >>> 6 * (3 - j2) & 63));
              }
            }
            var paddingChar = map.charAt(64);
            if (paddingChar) {
              while (base64Chars.length % 4) {
                base64Chars.push(paddingChar);
              }
            }
            return base64Chars.join("");
          },
          /**
           * Converts a Base64 string to a word array.
           *
           * @param {string} base64Str The Base64 string.
           *
           * @return {WordArray} The word array.
           *
           * @static
           *
           * @example
           *
           *     var wordArray = CryptoJS.enc.Base64.parse(base64String);
           */
          parse: function(base64Str) {
            var base64StrLength = base64Str.length;
            var map = this._map;
            var reverseMap = this._reverseMap;
            if (!reverseMap) {
              reverseMap = this._reverseMap = [];
              for (var j2 = 0; j2 < map.length; j2++) {
                reverseMap[map.charCodeAt(j2)] = j2;
              }
            }
            var paddingChar = map.charAt(64);
            if (paddingChar) {
              var paddingIndex = base64Str.indexOf(paddingChar);
              if (paddingIndex !== -1) {
                base64StrLength = paddingIndex;
              }
            }
            return parseLoop(base64Str, base64StrLength, reverseMap);
          },
          _map: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/="
        };
        function parseLoop(base64Str, base64StrLength, reverseMap) {
          var words = [];
          var nBytes = 0;
          for (var i2 = 0; i2 < base64StrLength; i2++) {
            if (i2 % 4) {
              var bits1 = reverseMap[base64Str.charCodeAt(i2 - 1)] << i2 % 4 * 2;
              var bits2 = reverseMap[base64Str.charCodeAt(i2)] >>> 6 - i2 % 4 * 2;
              var bitsCombined = bits1 | bits2;
              words[nBytes >>> 2] |= bitsCombined << 24 - nBytes % 4 * 8;
              nBytes++;
            }
          }
          return WordArray.create(words, nBytes);
        }
      })();
      (function() {
        var C2 = CryptoJS2;
        var C_lib = C2.lib;
        var WordArray = C_lib.WordArray;
        var C_enc = C2.enc;
        var Base64url = C_enc.Base64url = {
          /**
           * Converts a word array to a Base64url string.
           *
           * @param {WordArray} wordArray The word array.
           *
           * @param {boolean} urlSafe Whether to use url safe
           *
           * @return {string} The Base64url string.
           *
           * @static
           *
           * @example
           *
           *     var base64String = CryptoJS.enc.Base64url.stringify(wordArray);
           */
          stringify: function(wordArray, urlSafe = true) {
            var words = wordArray.words;
            var sigBytes = wordArray.sigBytes;
            var map = urlSafe ? this._safe_map : this._map;
            wordArray.clamp();
            var base64Chars = [];
            for (var i2 = 0; i2 < sigBytes; i2 += 3) {
              var byte1 = words[i2 >>> 2] >>> 24 - i2 % 4 * 8 & 255;
              var byte2 = words[i2 + 1 >>> 2] >>> 24 - (i2 + 1) % 4 * 8 & 255;
              var byte3 = words[i2 + 2 >>> 2] >>> 24 - (i2 + 2) % 4 * 8 & 255;
              var triplet = byte1 << 16 | byte2 << 8 | byte3;
              for (var j2 = 0; j2 < 4 && i2 + j2 * 0.75 < sigBytes; j2++) {
                base64Chars.push(map.charAt(triplet >>> 6 * (3 - j2) & 63));
              }
            }
            var paddingChar = map.charAt(64);
            if (paddingChar) {
              while (base64Chars.length % 4) {
                base64Chars.push(paddingChar);
              }
            }
            return base64Chars.join("");
          },
          /**
           * Converts a Base64url string to a word array.
           *
           * @param {string} base64Str The Base64url string.
           *
           * @param {boolean} urlSafe Whether to use url safe
           *
           * @return {WordArray} The word array.
           *
           * @static
           *
           * @example
           *
           *     var wordArray = CryptoJS.enc.Base64url.parse(base64String);
           */
          parse: function(base64Str, urlSafe = true) {
            var base64StrLength = base64Str.length;
            var map = urlSafe ? this._safe_map : this._map;
            var reverseMap = this._reverseMap;
            if (!reverseMap) {
              reverseMap = this._reverseMap = [];
              for (var j2 = 0; j2 < map.length; j2++) {
                reverseMap[map.charCodeAt(j2)] = j2;
              }
            }
            var paddingChar = map.charAt(64);
            if (paddingChar) {
              var paddingIndex = base64Str.indexOf(paddingChar);
              if (paddingIndex !== -1) {
                base64StrLength = paddingIndex;
              }
            }
            return parseLoop(base64Str, base64StrLength, reverseMap);
          },
          _map: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=",
          _safe_map: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"
        };
        function parseLoop(base64Str, base64StrLength, reverseMap) {
          var words = [];
          var nBytes = 0;
          for (var i2 = 0; i2 < base64StrLength; i2++) {
            if (i2 % 4) {
              var bits1 = reverseMap[base64Str.charCodeAt(i2 - 1)] << i2 % 4 * 2;
              var bits2 = reverseMap[base64Str.charCodeAt(i2)] >>> 6 - i2 % 4 * 2;
              var bitsCombined = bits1 | bits2;
              words[nBytes >>> 2] |= bitsCombined << 24 - nBytes % 4 * 8;
              nBytes++;
            }
          }
          return WordArray.create(words, nBytes);
        }
      })();
      (function(Math2) {
        var C2 = CryptoJS2;
        var C_lib = C2.lib;
        var WordArray = C_lib.WordArray;
        var Hasher = C_lib.Hasher;
        var C_algo = C2.algo;
        var T2 = [];
        (function() {
          for (var i2 = 0; i2 < 64; i2++) {
            T2[i2] = Math2.abs(Math2.sin(i2 + 1)) * 4294967296 | 0;
          }
        })();
        var MD5 = C_algo.MD5 = Hasher.extend({
          _doReset: function() {
            this._hash = new WordArray.init([
              1732584193,
              4023233417,
              2562383102,
              271733878
            ]);
          },
          _doProcessBlock: function(M2, offset) {
            for (var i2 = 0; i2 < 16; i2++) {
              var offset_i = offset + i2;
              var M_offset_i = M2[offset_i];
              M2[offset_i] = (M_offset_i << 8 | M_offset_i >>> 24) & 16711935 | (M_offset_i << 24 | M_offset_i >>> 8) & 4278255360;
            }
            var H2 = this._hash.words;
            var M_offset_0 = M2[offset + 0];
            var M_offset_1 = M2[offset + 1];
            var M_offset_2 = M2[offset + 2];
            var M_offset_3 = M2[offset + 3];
            var M_offset_4 = M2[offset + 4];
            var M_offset_5 = M2[offset + 5];
            var M_offset_6 = M2[offset + 6];
            var M_offset_7 = M2[offset + 7];
            var M_offset_8 = M2[offset + 8];
            var M_offset_9 = M2[offset + 9];
            var M_offset_10 = M2[offset + 10];
            var M_offset_11 = M2[offset + 11];
            var M_offset_12 = M2[offset + 12];
            var M_offset_13 = M2[offset + 13];
            var M_offset_14 = M2[offset + 14];
            var M_offset_15 = M2[offset + 15];
            var a2 = H2[0];
            var b2 = H2[1];
            var c2 = H2[2];
            var d3 = H2[3];
            a2 = FF(a2, b2, c2, d3, M_offset_0, 7, T2[0]);
            d3 = FF(d3, a2, b2, c2, M_offset_1, 12, T2[1]);
            c2 = FF(c2, d3, a2, b2, M_offset_2, 17, T2[2]);
            b2 = FF(b2, c2, d3, a2, M_offset_3, 22, T2[3]);
            a2 = FF(a2, b2, c2, d3, M_offset_4, 7, T2[4]);
            d3 = FF(d3, a2, b2, c2, M_offset_5, 12, T2[5]);
            c2 = FF(c2, d3, a2, b2, M_offset_6, 17, T2[6]);
            b2 = FF(b2, c2, d3, a2, M_offset_7, 22, T2[7]);
            a2 = FF(a2, b2, c2, d3, M_offset_8, 7, T2[8]);
            d3 = FF(d3, a2, b2, c2, M_offset_9, 12, T2[9]);
            c2 = FF(c2, d3, a2, b2, M_offset_10, 17, T2[10]);
            b2 = FF(b2, c2, d3, a2, M_offset_11, 22, T2[11]);
            a2 = FF(a2, b2, c2, d3, M_offset_12, 7, T2[12]);
            d3 = FF(d3, a2, b2, c2, M_offset_13, 12, T2[13]);
            c2 = FF(c2, d3, a2, b2, M_offset_14, 17, T2[14]);
            b2 = FF(b2, c2, d3, a2, M_offset_15, 22, T2[15]);
            a2 = GG(a2, b2, c2, d3, M_offset_1, 5, T2[16]);
            d3 = GG(d3, a2, b2, c2, M_offset_6, 9, T2[17]);
            c2 = GG(c2, d3, a2, b2, M_offset_11, 14, T2[18]);
            b2 = GG(b2, c2, d3, a2, M_offset_0, 20, T2[19]);
            a2 = GG(a2, b2, c2, d3, M_offset_5, 5, T2[20]);
            d3 = GG(d3, a2, b2, c2, M_offset_10, 9, T2[21]);
            c2 = GG(c2, d3, a2, b2, M_offset_15, 14, T2[22]);
            b2 = GG(b2, c2, d3, a2, M_offset_4, 20, T2[23]);
            a2 = GG(a2, b2, c2, d3, M_offset_9, 5, T2[24]);
            d3 = GG(d3, a2, b2, c2, M_offset_14, 9, T2[25]);
            c2 = GG(c2, d3, a2, b2, M_offset_3, 14, T2[26]);
            b2 = GG(b2, c2, d3, a2, M_offset_8, 20, T2[27]);
            a2 = GG(a2, b2, c2, d3, M_offset_13, 5, T2[28]);
            d3 = GG(d3, a2, b2, c2, M_offset_2, 9, T2[29]);
            c2 = GG(c2, d3, a2, b2, M_offset_7, 14, T2[30]);
            b2 = GG(b2, c2, d3, a2, M_offset_12, 20, T2[31]);
            a2 = HH(a2, b2, c2, d3, M_offset_5, 4, T2[32]);
            d3 = HH(d3, a2, b2, c2, M_offset_8, 11, T2[33]);
            c2 = HH(c2, d3, a2, b2, M_offset_11, 16, T2[34]);
            b2 = HH(b2, c2, d3, a2, M_offset_14, 23, T2[35]);
            a2 = HH(a2, b2, c2, d3, M_offset_1, 4, T2[36]);
            d3 = HH(d3, a2, b2, c2, M_offset_4, 11, T2[37]);
            c2 = HH(c2, d3, a2, b2, M_offset_7, 16, T2[38]);
            b2 = HH(b2, c2, d3, a2, M_offset_10, 23, T2[39]);
            a2 = HH(a2, b2, c2, d3, M_offset_13, 4, T2[40]);
            d3 = HH(d3, a2, b2, c2, M_offset_0, 11, T2[41]);
            c2 = HH(c2, d3, a2, b2, M_offset_3, 16, T2[42]);
            b2 = HH(b2, c2, d3, a2, M_offset_6, 23, T2[43]);
            a2 = HH(a2, b2, c2, d3, M_offset_9, 4, T2[44]);
            d3 = HH(d3, a2, b2, c2, M_offset_12, 11, T2[45]);
            c2 = HH(c2, d3, a2, b2, M_offset_15, 16, T2[46]);
            b2 = HH(b2, c2, d3, a2, M_offset_2, 23, T2[47]);
            a2 = II(a2, b2, c2, d3, M_offset_0, 6, T2[48]);
            d3 = II(d3, a2, b2, c2, M_offset_7, 10, T2[49]);
            c2 = II(c2, d3, a2, b2, M_offset_14, 15, T2[50]);
            b2 = II(b2, c2, d3, a2, M_offset_5, 21, T2[51]);
            a2 = II(a2, b2, c2, d3, M_offset_12, 6, T2[52]);
            d3 = II(d3, a2, b2, c2, M_offset_3, 10, T2[53]);
            c2 = II(c2, d3, a2, b2, M_offset_10, 15, T2[54]);
            b2 = II(b2, c2, d3, a2, M_offset_1, 21, T2[55]);
            a2 = II(a2, b2, c2, d3, M_offset_8, 6, T2[56]);
            d3 = II(d3, a2, b2, c2, M_offset_15, 10, T2[57]);
            c2 = II(c2, d3, a2, b2, M_offset_6, 15, T2[58]);
            b2 = II(b2, c2, d3, a2, M_offset_13, 21, T2[59]);
            a2 = II(a2, b2, c2, d3, M_offset_4, 6, T2[60]);
            d3 = II(d3, a2, b2, c2, M_offset_11, 10, T2[61]);
            c2 = II(c2, d3, a2, b2, M_offset_2, 15, T2[62]);
            b2 = II(b2, c2, d3, a2, M_offset_9, 21, T2[63]);
            H2[0] = H2[0] + a2 | 0;
            H2[1] = H2[1] + b2 | 0;
            H2[2] = H2[2] + c2 | 0;
            H2[3] = H2[3] + d3 | 0;
          },
          _doFinalize: function() {
            var data = this._data;
            var dataWords = data.words;
            var nBitsTotal = this._nDataBytes * 8;
            var nBitsLeft = data.sigBytes * 8;
            dataWords[nBitsLeft >>> 5] |= 128 << 24 - nBitsLeft % 32;
            var nBitsTotalH = Math2.floor(nBitsTotal / 4294967296);
            var nBitsTotalL = nBitsTotal;
            dataWords[(nBitsLeft + 64 >>> 9 << 4) + 15] = (nBitsTotalH << 8 | nBitsTotalH >>> 24) & 16711935 | (nBitsTotalH << 24 | nBitsTotalH >>> 8) & 4278255360;
            dataWords[(nBitsLeft + 64 >>> 9 << 4) + 14] = (nBitsTotalL << 8 | nBitsTotalL >>> 24) & 16711935 | (nBitsTotalL << 24 | nBitsTotalL >>> 8) & 4278255360;
            data.sigBytes = (dataWords.length + 1) * 4;
            this._process();
            var hash = this._hash;
            var H2 = hash.words;
            for (var i2 = 0; i2 < 4; i2++) {
              var H_i = H2[i2];
              H2[i2] = (H_i << 8 | H_i >>> 24) & 16711935 | (H_i << 24 | H_i >>> 8) & 4278255360;
            }
            return hash;
          },
          clone: function() {
            var clone = Hasher.clone.call(this);
            clone._hash = this._hash.clone();
            return clone;
          }
        });
        function FF(a2, b2, c2, d3, x2, s2, t3) {
          var n2 = a2 + (b2 & c2 | ~b2 & d3) + x2 + t3;
          return (n2 << s2 | n2 >>> 32 - s2) + b2;
        }
        function GG(a2, b2, c2, d3, x2, s2, t3) {
          var n2 = a2 + (b2 & d3 | c2 & ~d3) + x2 + t3;
          return (n2 << s2 | n2 >>> 32 - s2) + b2;
        }
        function HH(a2, b2, c2, d3, x2, s2, t3) {
          var n2 = a2 + (b2 ^ c2 ^ d3) + x2 + t3;
          return (n2 << s2 | n2 >>> 32 - s2) + b2;
        }
        function II(a2, b2, c2, d3, x2, s2, t3) {
          var n2 = a2 + (c2 ^ (b2 | ~d3)) + x2 + t3;
          return (n2 << s2 | n2 >>> 32 - s2) + b2;
        }
        C2.MD5 = Hasher._createHelper(MD5);
        C2.HmacMD5 = Hasher._createHmacHelper(MD5);
      })(Math);
      (function() {
        var C2 = CryptoJS2;
        var C_lib = C2.lib;
        var WordArray = C_lib.WordArray;
        var Hasher = C_lib.Hasher;
        var C_algo = C2.algo;
        var W2 = [];
        var SHA1 = C_algo.SHA1 = Hasher.extend({
          _doReset: function() {
            this._hash = new WordArray.init([
              1732584193,
              4023233417,
              2562383102,
              271733878,
              3285377520
            ]);
          },
          _doProcessBlock: function(M2, offset) {
            var H2 = this._hash.words;
            var a2 = H2[0];
            var b2 = H2[1];
            var c2 = H2[2];
            var d3 = H2[3];
            var e9 = H2[4];
            for (var i2 = 0; i2 < 80; i2++) {
              if (i2 < 16) {
                W2[i2] = M2[offset + i2] | 0;
              } else {
                var n2 = W2[i2 - 3] ^ W2[i2 - 8] ^ W2[i2 - 14] ^ W2[i2 - 16];
                W2[i2] = n2 << 1 | n2 >>> 31;
              }
              var t3 = (a2 << 5 | a2 >>> 27) + e9 + W2[i2];
              if (i2 < 20) {
                t3 += (b2 & c2 | ~b2 & d3) + 1518500249;
              } else if (i2 < 40) {
                t3 += (b2 ^ c2 ^ d3) + 1859775393;
              } else if (i2 < 60) {
                t3 += (b2 & c2 | b2 & d3 | c2 & d3) - 1894007588;
              } else {
                t3 += (b2 ^ c2 ^ d3) - 899497514;
              }
              e9 = d3;
              d3 = c2;
              c2 = b2 << 30 | b2 >>> 2;
              b2 = a2;
              a2 = t3;
            }
            H2[0] = H2[0] + a2 | 0;
            H2[1] = H2[1] + b2 | 0;
            H2[2] = H2[2] + c2 | 0;
            H2[3] = H2[3] + d3 | 0;
            H2[4] = H2[4] + e9 | 0;
          },
          _doFinalize: function() {
            var data = this._data;
            var dataWords = data.words;
            var nBitsTotal = this._nDataBytes * 8;
            var nBitsLeft = data.sigBytes * 8;
            dataWords[nBitsLeft >>> 5] |= 128 << 24 - nBitsLeft % 32;
            dataWords[(nBitsLeft + 64 >>> 9 << 4) + 14] = Math.floor(nBitsTotal / 4294967296);
            dataWords[(nBitsLeft + 64 >>> 9 << 4) + 15] = nBitsTotal;
            data.sigBytes = dataWords.length * 4;
            this._process();
            return this._hash;
          },
          clone: function() {
            var clone = Hasher.clone.call(this);
            clone._hash = this._hash.clone();
            return clone;
          }
        });
        C2.SHA1 = Hasher._createHelper(SHA1);
        C2.HmacSHA1 = Hasher._createHmacHelper(SHA1);
      })();
      (function(Math2) {
        var C2 = CryptoJS2;
        var C_lib = C2.lib;
        var WordArray = C_lib.WordArray;
        var Hasher = C_lib.Hasher;
        var C_algo = C2.algo;
        var H2 = [];
        var K2 = [];
        (function() {
          function isPrime(n3) {
            var sqrtN = Math2.sqrt(n3);
            for (var factor = 2; factor <= sqrtN; factor++) {
              if (!(n3 % factor)) {
                return false;
              }
            }
            return true;
          }
          function getFractionalBits(n3) {
            return (n3 - (n3 | 0)) * 4294967296 | 0;
          }
          var n2 = 2;
          var nPrime = 0;
          while (nPrime < 64) {
            if (isPrime(n2)) {
              if (nPrime < 8) {
                H2[nPrime] = getFractionalBits(Math2.pow(n2, 1 / 2));
              }
              K2[nPrime] = getFractionalBits(Math2.pow(n2, 1 / 3));
              nPrime++;
            }
            n2++;
          }
        })();
        var W2 = [];
        var SHA256 = C_algo.SHA256 = Hasher.extend({
          _doReset: function() {
            this._hash = new WordArray.init(H2.slice(0));
          },
          _doProcessBlock: function(M2, offset) {
            var H3 = this._hash.words;
            var a2 = H3[0];
            var b2 = H3[1];
            var c2 = H3[2];
            var d3 = H3[3];
            var e9 = H3[4];
            var f2 = H3[5];
            var g2 = H3[6];
            var h2 = H3[7];
            for (var i2 = 0; i2 < 64; i2++) {
              if (i2 < 16) {
                W2[i2] = M2[offset + i2] | 0;
              } else {
                var gamma0x = W2[i2 - 15];
                var gamma0 = (gamma0x << 25 | gamma0x >>> 7) ^ (gamma0x << 14 | gamma0x >>> 18) ^ gamma0x >>> 3;
                var gamma1x = W2[i2 - 2];
                var gamma1 = (gamma1x << 15 | gamma1x >>> 17) ^ (gamma1x << 13 | gamma1x >>> 19) ^ gamma1x >>> 10;
                W2[i2] = gamma0 + W2[i2 - 7] + gamma1 + W2[i2 - 16];
              }
              var ch2 = e9 & f2 ^ ~e9 & g2;
              var maj = a2 & b2 ^ a2 & c2 ^ b2 & c2;
              var sigma0 = (a2 << 30 | a2 >>> 2) ^ (a2 << 19 | a2 >>> 13) ^ (a2 << 10 | a2 >>> 22);
              var sigma1 = (e9 << 26 | e9 >>> 6) ^ (e9 << 21 | e9 >>> 11) ^ (e9 << 7 | e9 >>> 25);
              var t12 = h2 + sigma1 + ch2 + K2[i2] + W2[i2];
              var t22 = sigma0 + maj;
              h2 = g2;
              g2 = f2;
              f2 = e9;
              e9 = d3 + t12 | 0;
              d3 = c2;
              c2 = b2;
              b2 = a2;
              a2 = t12 + t22 | 0;
            }
            H3[0] = H3[0] + a2 | 0;
            H3[1] = H3[1] + b2 | 0;
            H3[2] = H3[2] + c2 | 0;
            H3[3] = H3[3] + d3 | 0;
            H3[4] = H3[4] + e9 | 0;
            H3[5] = H3[5] + f2 | 0;
            H3[6] = H3[6] + g2 | 0;
            H3[7] = H3[7] + h2 | 0;
          },
          _doFinalize: function() {
            var data = this._data;
            var dataWords = data.words;
            var nBitsTotal = this._nDataBytes * 8;
            var nBitsLeft = data.sigBytes * 8;
            dataWords[nBitsLeft >>> 5] |= 128 << 24 - nBitsLeft % 32;
            dataWords[(nBitsLeft + 64 >>> 9 << 4) + 14] = Math2.floor(nBitsTotal / 4294967296);
            dataWords[(nBitsLeft + 64 >>> 9 << 4) + 15] = nBitsTotal;
            data.sigBytes = dataWords.length * 4;
            this._process();
            return this._hash;
          },
          clone: function() {
            var clone = Hasher.clone.call(this);
            clone._hash = this._hash.clone();
            return clone;
          }
        });
        C2.SHA256 = Hasher._createHelper(SHA256);
        C2.HmacSHA256 = Hasher._createHmacHelper(SHA256);
      })(Math);
      (function() {
        var C2 = CryptoJS2;
        var C_lib = C2.lib;
        var WordArray = C_lib.WordArray;
        var C_algo = C2.algo;
        var SHA256 = C_algo.SHA256;
        var SHA224 = C_algo.SHA224 = SHA256.extend({
          _doReset: function() {
            this._hash = new WordArray.init([
              3238371032,
              914150663,
              812702999,
              4144912697,
              4290775857,
              1750603025,
              1694076839,
              3204075428
            ]);
          },
          _doFinalize: function() {
            var hash = SHA256._doFinalize.call(this);
            hash.sigBytes -= 4;
            return hash;
          }
        });
        C2.SHA224 = SHA256._createHelper(SHA224);
        C2.HmacSHA224 = SHA256._createHmacHelper(SHA224);
      })();
      (function() {
        var C2 = CryptoJS2;
        var C_lib = C2.lib;
        var Hasher = C_lib.Hasher;
        var C_x64 = C2.x64;
        var X64Word = C_x64.Word;
        var X64WordArray = C_x64.WordArray;
        var C_algo = C2.algo;
        function X64Word_create() {
          return X64Word.create.apply(X64Word, arguments);
        }
        var K2 = [
          X64Word_create(1116352408, 3609767458),
          X64Word_create(1899447441, 602891725),
          X64Word_create(3049323471, 3964484399),
          X64Word_create(3921009573, 2173295548),
          X64Word_create(961987163, 4081628472),
          X64Word_create(1508970993, 3053834265),
          X64Word_create(2453635748, 2937671579),
          X64Word_create(2870763221, 3664609560),
          X64Word_create(3624381080, 2734883394),
          X64Word_create(310598401, 1164996542),
          X64Word_create(607225278, 1323610764),
          X64Word_create(1426881987, 3590304994),
          X64Word_create(1925078388, 4068182383),
          X64Word_create(2162078206, 991336113),
          X64Word_create(2614888103, 633803317),
          X64Word_create(3248222580, 3479774868),
          X64Word_create(3835390401, 2666613458),
          X64Word_create(4022224774, 944711139),
          X64Word_create(264347078, 2341262773),
          X64Word_create(604807628, 2007800933),
          X64Word_create(770255983, 1495990901),
          X64Word_create(1249150122, 1856431235),
          X64Word_create(1555081692, 3175218132),
          X64Word_create(1996064986, 2198950837),
          X64Word_create(2554220882, 3999719339),
          X64Word_create(2821834349, 766784016),
          X64Word_create(2952996808, 2566594879),
          X64Word_create(3210313671, 3203337956),
          X64Word_create(3336571891, 1034457026),
          X64Word_create(3584528711, 2466948901),
          X64Word_create(113926993, 3758326383),
          X64Word_create(338241895, 168717936),
          X64Word_create(666307205, 1188179964),
          X64Word_create(773529912, 1546045734),
          X64Word_create(1294757372, 1522805485),
          X64Word_create(1396182291, 2643833823),
          X64Word_create(1695183700, 2343527390),
          X64Word_create(1986661051, 1014477480),
          X64Word_create(2177026350, 1206759142),
          X64Word_create(2456956037, 344077627),
          X64Word_create(2730485921, 1290863460),
          X64Word_create(2820302411, 3158454273),
          X64Word_create(3259730800, 3505952657),
          X64Word_create(3345764771, 106217008),
          X64Word_create(3516065817, 3606008344),
          X64Word_create(3600352804, 1432725776),
          X64Word_create(4094571909, 1467031594),
          X64Word_create(275423344, 851169720),
          X64Word_create(430227734, 3100823752),
          X64Word_create(506948616, 1363258195),
          X64Word_create(659060556, 3750685593),
          X64Word_create(883997877, 3785050280),
          X64Word_create(958139571, 3318307427),
          X64Word_create(1322822218, 3812723403),
          X64Word_create(1537002063, 2003034995),
          X64Word_create(1747873779, 3602036899),
          X64Word_create(1955562222, 1575990012),
          X64Word_create(2024104815, 1125592928),
          X64Word_create(2227730452, 2716904306),
          X64Word_create(2361852424, 442776044),
          X64Word_create(2428436474, 593698344),
          X64Word_create(2756734187, 3733110249),
          X64Word_create(3204031479, 2999351573),
          X64Word_create(3329325298, 3815920427),
          X64Word_create(3391569614, 3928383900),
          X64Word_create(3515267271, 566280711),
          X64Word_create(3940187606, 3454069534),
          X64Word_create(4118630271, 4000239992),
          X64Word_create(116418474, 1914138554),
          X64Word_create(174292421, 2731055270),
          X64Word_create(289380356, 3203993006),
          X64Word_create(460393269, 320620315),
          X64Word_create(685471733, 587496836),
          X64Word_create(852142971, 1086792851),
          X64Word_create(1017036298, 365543100),
          X64Word_create(1126000580, 2618297676),
          X64Word_create(1288033470, 3409855158),
          X64Word_create(1501505948, 4234509866),
          X64Word_create(1607167915, 987167468),
          X64Word_create(1816402316, 1246189591)
        ];
        var W2 = [];
        (function() {
          for (var i2 = 0; i2 < 80; i2++) {
            W2[i2] = X64Word_create();
          }
        })();
        var SHA512 = C_algo.SHA512 = Hasher.extend({
          _doReset: function() {
            this._hash = new X64WordArray.init([
              new X64Word.init(1779033703, 4089235720),
              new X64Word.init(3144134277, 2227873595),
              new X64Word.init(1013904242, 4271175723),
              new X64Word.init(2773480762, 1595750129),
              new X64Word.init(1359893119, 2917565137),
              new X64Word.init(2600822924, 725511199),
              new X64Word.init(528734635, 4215389547),
              new X64Word.init(1541459225, 327033209)
            ]);
          },
          _doProcessBlock: function(M2, offset) {
            var H2 = this._hash.words;
            var H0 = H2[0];
            var H1 = H2[1];
            var H22 = H2[2];
            var H3 = H2[3];
            var H4 = H2[4];
            var H5 = H2[5];
            var H6 = H2[6];
            var H7 = H2[7];
            var H0h = H0.high;
            var H0l = H0.low;
            var H1h = H1.high;
            var H1l = H1.low;
            var H2h = H22.high;
            var H2l = H22.low;
            var H3h = H3.high;
            var H3l = H3.low;
            var H4h = H4.high;
            var H4l = H4.low;
            var H5h = H5.high;
            var H5l = H5.low;
            var H6h = H6.high;
            var H6l = H6.low;
            var H7h = H7.high;
            var H7l = H7.low;
            var ah2 = H0h;
            var al2 = H0l;
            var bh = H1h;
            var bl2 = H1l;
            var ch2 = H2h;
            var cl2 = H2l;
            var dh = H3h;
            var dl2 = H3l;
            var eh2 = H4h;
            var el2 = H4l;
            var fh = H5h;
            var fl2 = H5l;
            var gh = H6h;
            var gl2 = H6l;
            var hh2 = H7h;
            var hl2 = H7l;
            for (var i2 = 0; i2 < 80; i2++) {
              var Wil;
              var Wih;
              var Wi2 = W2[i2];
              if (i2 < 16) {
                Wih = Wi2.high = M2[offset + i2 * 2] | 0;
                Wil = Wi2.low = M2[offset + i2 * 2 + 1] | 0;
              } else {
                var gamma0x = W2[i2 - 15];
                var gamma0xh = gamma0x.high;
                var gamma0xl = gamma0x.low;
                var gamma0h = (gamma0xh >>> 1 | gamma0xl << 31) ^ (gamma0xh >>> 8 | gamma0xl << 24) ^ gamma0xh >>> 7;
                var gamma0l = (gamma0xl >>> 1 | gamma0xh << 31) ^ (gamma0xl >>> 8 | gamma0xh << 24) ^ (gamma0xl >>> 7 | gamma0xh << 25);
                var gamma1x = W2[i2 - 2];
                var gamma1xh = gamma1x.high;
                var gamma1xl = gamma1x.low;
                var gamma1h = (gamma1xh >>> 19 | gamma1xl << 13) ^ (gamma1xh << 3 | gamma1xl >>> 29) ^ gamma1xh >>> 6;
                var gamma1l = (gamma1xl >>> 19 | gamma1xh << 13) ^ (gamma1xl << 3 | gamma1xh >>> 29) ^ (gamma1xl >>> 6 | gamma1xh << 26);
                var Wi7 = W2[i2 - 7];
                var Wi7h = Wi7.high;
                var Wi7l = Wi7.low;
                var Wi16 = W2[i2 - 16];
                var Wi16h = Wi16.high;
                var Wi16l = Wi16.low;
                Wil = gamma0l + Wi7l;
                Wih = gamma0h + Wi7h + (Wil >>> 0 < gamma0l >>> 0 ? 1 : 0);
                Wil = Wil + gamma1l;
                Wih = Wih + gamma1h + (Wil >>> 0 < gamma1l >>> 0 ? 1 : 0);
                Wil = Wil + Wi16l;
                Wih = Wih + Wi16h + (Wil >>> 0 < Wi16l >>> 0 ? 1 : 0);
                Wi2.high = Wih;
                Wi2.low = Wil;
              }
              var chh = eh2 & fh ^ ~eh2 & gh;
              var chl = el2 & fl2 ^ ~el2 & gl2;
              var majh = ah2 & bh ^ ah2 & ch2 ^ bh & ch2;
              var majl = al2 & bl2 ^ al2 & cl2 ^ bl2 & cl2;
              var sigma0h = (ah2 >>> 28 | al2 << 4) ^ (ah2 << 30 | al2 >>> 2) ^ (ah2 << 25 | al2 >>> 7);
              var sigma0l = (al2 >>> 28 | ah2 << 4) ^ (al2 << 30 | ah2 >>> 2) ^ (al2 << 25 | ah2 >>> 7);
              var sigma1h = (eh2 >>> 14 | el2 << 18) ^ (eh2 >>> 18 | el2 << 14) ^ (eh2 << 23 | el2 >>> 9);
              var sigma1l = (el2 >>> 14 | eh2 << 18) ^ (el2 >>> 18 | eh2 << 14) ^ (el2 << 23 | eh2 >>> 9);
              var Ki2 = K2[i2];
              var Kih = Ki2.high;
              var Kil = Ki2.low;
              var t1l = hl2 + sigma1l;
              var t1h = hh2 + sigma1h + (t1l >>> 0 < hl2 >>> 0 ? 1 : 0);
              var t1l = t1l + chl;
              var t1h = t1h + chh + (t1l >>> 0 < chl >>> 0 ? 1 : 0);
              var t1l = t1l + Kil;
              var t1h = t1h + Kih + (t1l >>> 0 < Kil >>> 0 ? 1 : 0);
              var t1l = t1l + Wil;
              var t1h = t1h + Wih + (t1l >>> 0 < Wil >>> 0 ? 1 : 0);
              var t2l = sigma0l + majl;
              var t2h = sigma0h + majh + (t2l >>> 0 < sigma0l >>> 0 ? 1 : 0);
              hh2 = gh;
              hl2 = gl2;
              gh = fh;
              gl2 = fl2;
              fh = eh2;
              fl2 = el2;
              el2 = dl2 + t1l | 0;
              eh2 = dh + t1h + (el2 >>> 0 < dl2 >>> 0 ? 1 : 0) | 0;
              dh = ch2;
              dl2 = cl2;
              ch2 = bh;
              cl2 = bl2;
              bh = ah2;
              bl2 = al2;
              al2 = t1l + t2l | 0;
              ah2 = t1h + t2h + (al2 >>> 0 < t1l >>> 0 ? 1 : 0) | 0;
            }
            H0l = H0.low = H0l + al2;
            H0.high = H0h + ah2 + (H0l >>> 0 < al2 >>> 0 ? 1 : 0);
            H1l = H1.low = H1l + bl2;
            H1.high = H1h + bh + (H1l >>> 0 < bl2 >>> 0 ? 1 : 0);
            H2l = H22.low = H2l + cl2;
            H22.high = H2h + ch2 + (H2l >>> 0 < cl2 >>> 0 ? 1 : 0);
            H3l = H3.low = H3l + dl2;
            H3.high = H3h + dh + (H3l >>> 0 < dl2 >>> 0 ? 1 : 0);
            H4l = H4.low = H4l + el2;
            H4.high = H4h + eh2 + (H4l >>> 0 < el2 >>> 0 ? 1 : 0);
            H5l = H5.low = H5l + fl2;
            H5.high = H5h + fh + (H5l >>> 0 < fl2 >>> 0 ? 1 : 0);
            H6l = H6.low = H6l + gl2;
            H6.high = H6h + gh + (H6l >>> 0 < gl2 >>> 0 ? 1 : 0);
            H7l = H7.low = H7l + hl2;
            H7.high = H7h + hh2 + (H7l >>> 0 < hl2 >>> 0 ? 1 : 0);
          },
          _doFinalize: function() {
            var data = this._data;
            var dataWords = data.words;
            var nBitsTotal = this._nDataBytes * 8;
            var nBitsLeft = data.sigBytes * 8;
            dataWords[nBitsLeft >>> 5] |= 128 << 24 - nBitsLeft % 32;
            dataWords[(nBitsLeft + 128 >>> 10 << 5) + 30] = Math.floor(nBitsTotal / 4294967296);
            dataWords[(nBitsLeft + 128 >>> 10 << 5) + 31] = nBitsTotal;
            data.sigBytes = dataWords.length * 4;
            this._process();
            var hash = this._hash.toX32();
            return hash;
          },
          clone: function() {
            var clone = Hasher.clone.call(this);
            clone._hash = this._hash.clone();
            return clone;
          },
          blockSize: 1024 / 32
        });
        C2.SHA512 = Hasher._createHelper(SHA512);
        C2.HmacSHA512 = Hasher._createHmacHelper(SHA512);
      })();
      (function() {
        var C2 = CryptoJS2;
        var C_x64 = C2.x64;
        var X64Word = C_x64.Word;
        var X64WordArray = C_x64.WordArray;
        var C_algo = C2.algo;
        var SHA512 = C_algo.SHA512;
        var SHA384 = C_algo.SHA384 = SHA512.extend({
          _doReset: function() {
            this._hash = new X64WordArray.init([
              new X64Word.init(3418070365, 3238371032),
              new X64Word.init(1654270250, 914150663),
              new X64Word.init(2438529370, 812702999),
              new X64Word.init(355462360, 4144912697),
              new X64Word.init(1731405415, 4290775857),
              new X64Word.init(2394180231, 1750603025),
              new X64Word.init(3675008525, 1694076839),
              new X64Word.init(1203062813, 3204075428)
            ]);
          },
          _doFinalize: function() {
            var hash = SHA512._doFinalize.call(this);
            hash.sigBytes -= 16;
            return hash;
          }
        });
        C2.SHA384 = SHA512._createHelper(SHA384);
        C2.HmacSHA384 = SHA512._createHmacHelper(SHA384);
      })();
      (function(Math2) {
        var C2 = CryptoJS2;
        var C_lib = C2.lib;
        var WordArray = C_lib.WordArray;
        var Hasher = C_lib.Hasher;
        var C_x64 = C2.x64;
        var X64Word = C_x64.Word;
        var C_algo = C2.algo;
        var RHO_OFFSETS = [];
        var PI_INDEXES = [];
        var ROUND_CONSTANTS = [];
        (function() {
          var x2 = 1, y2 = 0;
          for (var t3 = 0; t3 < 24; t3++) {
            RHO_OFFSETS[x2 + 5 * y2] = (t3 + 1) * (t3 + 2) / 2 % 64;
            var newX = y2 % 5;
            var newY = (2 * x2 + 3 * y2) % 5;
            x2 = newX;
            y2 = newY;
          }
          for (var x2 = 0; x2 < 5; x2++) {
            for (var y2 = 0; y2 < 5; y2++) {
              PI_INDEXES[x2 + 5 * y2] = y2 + (2 * x2 + 3 * y2) % 5 * 5;
            }
          }
          var LFSR = 1;
          for (var i2 = 0; i2 < 24; i2++) {
            var roundConstantMsw = 0;
            var roundConstantLsw = 0;
            for (var j2 = 0; j2 < 7; j2++) {
              if (LFSR & 1) {
                var bitPosition = (1 << j2) - 1;
                if (bitPosition < 32) {
                  roundConstantLsw ^= 1 << bitPosition;
                } else {
                  roundConstantMsw ^= 1 << bitPosition - 32;
                }
              }
              if (LFSR & 128) {
                LFSR = LFSR << 1 ^ 113;
              } else {
                LFSR <<= 1;
              }
            }
            ROUND_CONSTANTS[i2] = X64Word.create(roundConstantMsw, roundConstantLsw);
          }
        })();
        var T2 = [];
        (function() {
          for (var i2 = 0; i2 < 25; i2++) {
            T2[i2] = X64Word.create();
          }
        })();
        var SHA3 = C_algo.SHA3 = Hasher.extend({
          /**
           * Configuration options.
           *
           * @property {number} outputLength
           *   The desired number of bits in the output hash.
           *   Only values permitted are: 224, 256, 384, 512.
           *   Default: 512
           */
          cfg: Hasher.cfg.extend({
            outputLength: 512
          }),
          _doReset: function() {
            var state = this._state = [];
            for (var i2 = 0; i2 < 25; i2++) {
              state[i2] = new X64Word.init();
            }
            this.blockSize = (1600 - 2 * this.cfg.outputLength) / 32;
          },
          _doProcessBlock: function(M2, offset) {
            var state = this._state;
            var nBlockSizeLanes = this.blockSize / 2;
            for (var i2 = 0; i2 < nBlockSizeLanes; i2++) {
              var M2i = M2[offset + 2 * i2];
              var M2i1 = M2[offset + 2 * i2 + 1];
              M2i = (M2i << 8 | M2i >>> 24) & 16711935 | (M2i << 24 | M2i >>> 8) & 4278255360;
              M2i1 = (M2i1 << 8 | M2i1 >>> 24) & 16711935 | (M2i1 << 24 | M2i1 >>> 8) & 4278255360;
              var lane = state[i2];
              lane.high ^= M2i1;
              lane.low ^= M2i;
            }
            for (var round = 0; round < 24; round++) {
              for (var x2 = 0; x2 < 5; x2++) {
                var tMsw = 0, tLsw = 0;
                for (var y2 = 0; y2 < 5; y2++) {
                  var lane = state[x2 + 5 * y2];
                  tMsw ^= lane.high;
                  tLsw ^= lane.low;
                }
                var Tx = T2[x2];
                Tx.high = tMsw;
                Tx.low = tLsw;
              }
              for (var x2 = 0; x2 < 5; x2++) {
                var Tx4 = T2[(x2 + 4) % 5];
                var Tx1 = T2[(x2 + 1) % 5];
                var Tx1Msw = Tx1.high;
                var Tx1Lsw = Tx1.low;
                var tMsw = Tx4.high ^ (Tx1Msw << 1 | Tx1Lsw >>> 31);
                var tLsw = Tx4.low ^ (Tx1Lsw << 1 | Tx1Msw >>> 31);
                for (var y2 = 0; y2 < 5; y2++) {
                  var lane = state[x2 + 5 * y2];
                  lane.high ^= tMsw;
                  lane.low ^= tLsw;
                }
              }
              for (var laneIndex = 1; laneIndex < 25; laneIndex++) {
                var tMsw;
                var tLsw;
                var lane = state[laneIndex];
                var laneMsw = lane.high;
                var laneLsw = lane.low;
                var rhoOffset = RHO_OFFSETS[laneIndex];
                if (rhoOffset < 32) {
                  tMsw = laneMsw << rhoOffset | laneLsw >>> 32 - rhoOffset;
                  tLsw = laneLsw << rhoOffset | laneMsw >>> 32 - rhoOffset;
                } else {
                  tMsw = laneLsw << rhoOffset - 32 | laneMsw >>> 64 - rhoOffset;
                  tLsw = laneMsw << rhoOffset - 32 | laneLsw >>> 64 - rhoOffset;
                }
                var TPiLane = T2[PI_INDEXES[laneIndex]];
                TPiLane.high = tMsw;
                TPiLane.low = tLsw;
              }
              var T0 = T2[0];
              var state0 = state[0];
              T0.high = state0.high;
              T0.low = state0.low;
              for (var x2 = 0; x2 < 5; x2++) {
                for (var y2 = 0; y2 < 5; y2++) {
                  var laneIndex = x2 + 5 * y2;
                  var lane = state[laneIndex];
                  var TLane = T2[laneIndex];
                  var Tx1Lane = T2[(x2 + 1) % 5 + 5 * y2];
                  var Tx2Lane = T2[(x2 + 2) % 5 + 5 * y2];
                  lane.high = TLane.high ^ ~Tx1Lane.high & Tx2Lane.high;
                  lane.low = TLane.low ^ ~Tx1Lane.low & Tx2Lane.low;
                }
              }
              var lane = state[0];
              var roundConstant = ROUND_CONSTANTS[round];
              lane.high ^= roundConstant.high;
              lane.low ^= roundConstant.low;
            }
          },
          _doFinalize: function() {
            var data = this._data;
            var dataWords = data.words;
            var nBitsTotal = this._nDataBytes * 8;
            var nBitsLeft = data.sigBytes * 8;
            var blockSizeBits = this.blockSize * 32;
            dataWords[nBitsLeft >>> 5] |= 1 << 24 - nBitsLeft % 32;
            dataWords[(Math2.ceil((nBitsLeft + 1) / blockSizeBits) * blockSizeBits >>> 5) - 1] |= 128;
            data.sigBytes = dataWords.length * 4;
            this._process();
            var state = this._state;
            var outputLengthBytes = this.cfg.outputLength / 8;
            var outputLengthLanes = outputLengthBytes / 8;
            var hashWords = [];
            for (var i2 = 0; i2 < outputLengthLanes; i2++) {
              var lane = state[i2];
              var laneMsw = lane.high;
              var laneLsw = lane.low;
              laneMsw = (laneMsw << 8 | laneMsw >>> 24) & 16711935 | (laneMsw << 24 | laneMsw >>> 8) & 4278255360;
              laneLsw = (laneLsw << 8 | laneLsw >>> 24) & 16711935 | (laneLsw << 24 | laneLsw >>> 8) & 4278255360;
              hashWords.push(laneLsw);
              hashWords.push(laneMsw);
            }
            return new WordArray.init(hashWords, outputLengthBytes);
          },
          clone: function() {
            var clone = Hasher.clone.call(this);
            var state = clone._state = this._state.slice(0);
            for (var i2 = 0; i2 < 25; i2++) {
              state[i2] = state[i2].clone();
            }
            return clone;
          }
        });
        C2.SHA3 = Hasher._createHelper(SHA3);
        C2.HmacSHA3 = Hasher._createHmacHelper(SHA3);
      })(Math);
      (function(Math2) {
        var C2 = CryptoJS2;
        var C_lib = C2.lib;
        var WordArray = C_lib.WordArray;
        var Hasher = C_lib.Hasher;
        var C_algo = C2.algo;
        var _zl = WordArray.create([
          0,
          1,
          2,
          3,
          4,
          5,
          6,
          7,
          8,
          9,
          10,
          11,
          12,
          13,
          14,
          15,
          7,
          4,
          13,
          1,
          10,
          6,
          15,
          3,
          12,
          0,
          9,
          5,
          2,
          14,
          11,
          8,
          3,
          10,
          14,
          4,
          9,
          15,
          8,
          1,
          2,
          7,
          0,
          6,
          13,
          11,
          5,
          12,
          1,
          9,
          11,
          10,
          0,
          8,
          12,
          4,
          13,
          3,
          7,
          15,
          14,
          5,
          6,
          2,
          4,
          0,
          5,
          9,
          7,
          12,
          2,
          10,
          14,
          1,
          3,
          8,
          11,
          6,
          15,
          13
        ]);
        var _zr = WordArray.create([
          5,
          14,
          7,
          0,
          9,
          2,
          11,
          4,
          13,
          6,
          15,
          8,
          1,
          10,
          3,
          12,
          6,
          11,
          3,
          7,
          0,
          13,
          5,
          10,
          14,
          15,
          8,
          12,
          4,
          9,
          1,
          2,
          15,
          5,
          1,
          3,
          7,
          14,
          6,
          9,
          11,
          8,
          12,
          2,
          10,
          0,
          4,
          13,
          8,
          6,
          4,
          1,
          3,
          11,
          15,
          0,
          5,
          12,
          2,
          13,
          9,
          7,
          10,
          14,
          12,
          15,
          10,
          4,
          1,
          5,
          8,
          7,
          6,
          2,
          13,
          14,
          0,
          3,
          9,
          11
        ]);
        var _sl = WordArray.create([
          11,
          14,
          15,
          12,
          5,
          8,
          7,
          9,
          11,
          13,
          14,
          15,
          6,
          7,
          9,
          8,
          7,
          6,
          8,
          13,
          11,
          9,
          7,
          15,
          7,
          12,
          15,
          9,
          11,
          7,
          13,
          12,
          11,
          13,
          6,
          7,
          14,
          9,
          13,
          15,
          14,
          8,
          13,
          6,
          5,
          12,
          7,
          5,
          11,
          12,
          14,
          15,
          14,
          15,
          9,
          8,
          9,
          14,
          5,
          6,
          8,
          6,
          5,
          12,
          9,
          15,
          5,
          11,
          6,
          8,
          13,
          12,
          5,
          12,
          13,
          14,
          11,
          8,
          5,
          6
        ]);
        var _sr = WordArray.create([
          8,
          9,
          9,
          11,
          13,
          15,
          15,
          5,
          7,
          7,
          8,
          11,
          14,
          14,
          12,
          6,
          9,
          13,
          15,
          7,
          12,
          8,
          9,
          11,
          7,
          7,
          12,
          7,
          6,
          15,
          13,
          11,
          9,
          7,
          15,
          11,
          8,
          6,
          6,
          14,
          12,
          13,
          5,
          14,
          13,
          13,
          7,
          5,
          15,
          5,
          8,
          11,
          14,
          14,
          6,
          14,
          6,
          9,
          12,
          9,
          12,
          5,
          15,
          8,
          8,
          5,
          12,
          9,
          12,
          5,
          14,
          6,
          8,
          13,
          6,
          5,
          15,
          13,
          11,
          11
        ]);
        var _hl = WordArray.create([0, 1518500249, 1859775393, 2400959708, 2840853838]);
        var _hr = WordArray.create([1352829926, 1548603684, 1836072691, 2053994217, 0]);
        var RIPEMD160 = C_algo.RIPEMD160 = Hasher.extend({
          _doReset: function() {
            this._hash = WordArray.create([1732584193, 4023233417, 2562383102, 271733878, 3285377520]);
          },
          _doProcessBlock: function(M2, offset) {
            for (var i2 = 0; i2 < 16; i2++) {
              var offset_i = offset + i2;
              var M_offset_i = M2[offset_i];
              M2[offset_i] = (M_offset_i << 8 | M_offset_i >>> 24) & 16711935 | (M_offset_i << 24 | M_offset_i >>> 8) & 4278255360;
            }
            var H2 = this._hash.words;
            var hl2 = _hl.words;
            var hr2 = _hr.words;
            var zl2 = _zl.words;
            var zr2 = _zr.words;
            var sl2 = _sl.words;
            var sr2 = _sr.words;
            var al2, bl2, cl2, dl2, el2;
            var ar2, br2, cr2, dr2, er2;
            ar2 = al2 = H2[0];
            br2 = bl2 = H2[1];
            cr2 = cl2 = H2[2];
            dr2 = dl2 = H2[3];
            er2 = el2 = H2[4];
            var t3;
            for (var i2 = 0; i2 < 80; i2 += 1) {
              t3 = al2 + M2[offset + zl2[i2]] | 0;
              if (i2 < 16) {
                t3 += f1(bl2, cl2, dl2) + hl2[0];
              } else if (i2 < 32) {
                t3 += f2(bl2, cl2, dl2) + hl2[1];
              } else if (i2 < 48) {
                t3 += f3(bl2, cl2, dl2) + hl2[2];
              } else if (i2 < 64) {
                t3 += f4(bl2, cl2, dl2) + hl2[3];
              } else {
                t3 += f5(bl2, cl2, dl2) + hl2[4];
              }
              t3 = t3 | 0;
              t3 = rotl(t3, sl2[i2]);
              t3 = t3 + el2 | 0;
              al2 = el2;
              el2 = dl2;
              dl2 = rotl(cl2, 10);
              cl2 = bl2;
              bl2 = t3;
              t3 = ar2 + M2[offset + zr2[i2]] | 0;
              if (i2 < 16) {
                t3 += f5(br2, cr2, dr2) + hr2[0];
              } else if (i2 < 32) {
                t3 += f4(br2, cr2, dr2) + hr2[1];
              } else if (i2 < 48) {
                t3 += f3(br2, cr2, dr2) + hr2[2];
              } else if (i2 < 64) {
                t3 += f2(br2, cr2, dr2) + hr2[3];
              } else {
                t3 += f1(br2, cr2, dr2) + hr2[4];
              }
              t3 = t3 | 0;
              t3 = rotl(t3, sr2[i2]);
              t3 = t3 + er2 | 0;
              ar2 = er2;
              er2 = dr2;
              dr2 = rotl(cr2, 10);
              cr2 = br2;
              br2 = t3;
            }
            t3 = H2[1] + cl2 + dr2 | 0;
            H2[1] = H2[2] + dl2 + er2 | 0;
            H2[2] = H2[3] + el2 + ar2 | 0;
            H2[3] = H2[4] + al2 + br2 | 0;
            H2[4] = H2[0] + bl2 + cr2 | 0;
            H2[0] = t3;
          },
          _doFinalize: function() {
            var data = this._data;
            var dataWords = data.words;
            var nBitsTotal = this._nDataBytes * 8;
            var nBitsLeft = data.sigBytes * 8;
            dataWords[nBitsLeft >>> 5] |= 128 << 24 - nBitsLeft % 32;
            dataWords[(nBitsLeft + 64 >>> 9 << 4) + 14] = (nBitsTotal << 8 | nBitsTotal >>> 24) & 16711935 | (nBitsTotal << 24 | nBitsTotal >>> 8) & 4278255360;
            data.sigBytes = (dataWords.length + 1) * 4;
            this._process();
            var hash = this._hash;
            var H2 = hash.words;
            for (var i2 = 0; i2 < 5; i2++) {
              var H_i = H2[i2];
              H2[i2] = (H_i << 8 | H_i >>> 24) & 16711935 | (H_i << 24 | H_i >>> 8) & 4278255360;
            }
            return hash;
          },
          clone: function() {
            var clone = Hasher.clone.call(this);
            clone._hash = this._hash.clone();
            return clone;
          }
        });
        function f1(x2, y2, z2) {
          return x2 ^ y2 ^ z2;
        }
        function f2(x2, y2, z2) {
          return x2 & y2 | ~x2 & z2;
        }
        function f3(x2, y2, z2) {
          return (x2 | ~y2) ^ z2;
        }
        function f4(x2, y2, z2) {
          return x2 & z2 | y2 & ~z2;
        }
        function f5(x2, y2, z2) {
          return x2 ^ (y2 | ~z2);
        }
        function rotl(x2, n2) {
          return x2 << n2 | x2 >>> 32 - n2;
        }
        C2.RIPEMD160 = Hasher._createHelper(RIPEMD160);
        C2.HmacRIPEMD160 = Hasher._createHmacHelper(RIPEMD160);
      })(Math);
      (function() {
        var C2 = CryptoJS2;
        var C_lib = C2.lib;
        var Base = C_lib.Base;
        var C_enc = C2.enc;
        var Utf8 = C_enc.Utf8;
        var C_algo = C2.algo;
        var HMAC = C_algo.HMAC = Base.extend({
          /**
           * Initializes a newly created HMAC.
           *
           * @param {Hasher} hasher The hash algorithm to use.
           * @param {WordArray|string} key The secret key.
           *
           * @example
           *
           *     var hmacHasher = CryptoJS.algo.HMAC.create(CryptoJS.algo.SHA256, key);
           */
          init: function(hasher, key2) {
            hasher = this._hasher = new hasher.init();
            if (typeof key2 == "string") {
              key2 = Utf8.parse(key2);
            }
            var hasherBlockSize = hasher.blockSize;
            var hasherBlockSizeBytes = hasherBlockSize * 4;
            if (key2.sigBytes > hasherBlockSizeBytes) {
              key2 = hasher.finalize(key2);
            }
            key2.clamp();
            var oKey = this._oKey = key2.clone();
            var iKey = this._iKey = key2.clone();
            var oKeyWords = oKey.words;
            var iKeyWords = iKey.words;
            for (var i2 = 0; i2 < hasherBlockSize; i2++) {
              oKeyWords[i2] ^= 1549556828;
              iKeyWords[i2] ^= 909522486;
            }
            oKey.sigBytes = iKey.sigBytes = hasherBlockSizeBytes;
            this.reset();
          },
          /**
           * Resets this HMAC to its initial state.
           *
           * @example
           *
           *     hmacHasher.reset();
           */
          reset: function() {
            var hasher = this._hasher;
            hasher.reset();
            hasher.update(this._iKey);
          },
          /**
           * Updates this HMAC with a message.
           *
           * @param {WordArray|string} messageUpdate The message to append.
           *
           * @return {HMAC} This HMAC instance.
           *
           * @example
           *
           *     hmacHasher.update('message');
           *     hmacHasher.update(wordArray);
           */
          update: function(messageUpdate) {
            this._hasher.update(messageUpdate);
            return this;
          },
          /**
           * Finalizes the HMAC computation.
           * Note that the finalize operation is effectively a destructive, read-once operation.
           *
           * @param {WordArray|string} messageUpdate (Optional) A final message update.
           *
           * @return {WordArray} The HMAC.
           *
           * @example
           *
           *     var hmac = hmacHasher.finalize();
           *     var hmac = hmacHasher.finalize('message');
           *     var hmac = hmacHasher.finalize(wordArray);
           */
          finalize: function(messageUpdate) {
            var hasher = this._hasher;
            var innerHash = hasher.finalize(messageUpdate);
            hasher.reset();
            var hmac = hasher.finalize(this._oKey.clone().concat(innerHash));
            return hmac;
          }
        });
      })();
      (function() {
        var C2 = CryptoJS2;
        var C_lib = C2.lib;
        var Base = C_lib.Base;
        var WordArray = C_lib.WordArray;
        var C_algo = C2.algo;
        var SHA1 = C_algo.SHA1;
        var HMAC = C_algo.HMAC;
        var PBKDF2 = C_algo.PBKDF2 = Base.extend({
          /**
           * Configuration options.
           *
           * @property {number} keySize The key size in words to generate. Default: 4 (128 bits)
           * @property {Hasher} hasher The hasher to use. Default: SHA1
           * @property {number} iterations The number of iterations to perform. Default: 1
           */
          cfg: Base.extend({
            keySize: 128 / 32,
            hasher: SHA1,
            iterations: 1
          }),
          /**
           * Initializes a newly created key derivation function.
           *
           * @param {Object} cfg (Optional) The configuration options to use for the derivation.
           *
           * @example
           *
           *     var kdf = CryptoJS.algo.PBKDF2.create();
           *     var kdf = CryptoJS.algo.PBKDF2.create({ keySize: 8 });
           *     var kdf = CryptoJS.algo.PBKDF2.create({ keySize: 8, iterations: 1000 });
           */
          init: function(cfg) {
            this.cfg = this.cfg.extend(cfg);
          },
          /**
           * Computes the Password-Based Key Derivation Function 2.
           *
           * @param {WordArray|string} password The password.
           * @param {WordArray|string} salt A salt.
           *
           * @return {WordArray} The derived key.
           *
           * @example
           *
           *     var key = kdf.compute(password, salt);
           */
          compute: function(password, salt) {
            var cfg = this.cfg;
            var hmac = HMAC.create(cfg.hasher, password);
            var derivedKey = WordArray.create();
            var blockIndex = WordArray.create([1]);
            var derivedKeyWords = derivedKey.words;
            var blockIndexWords = blockIndex.words;
            var keySize = cfg.keySize;
            var iterations = cfg.iterations;
            while (derivedKeyWords.length < keySize) {
              var block = hmac.update(salt).finalize(blockIndex);
              hmac.reset();
              var blockWords = block.words;
              var blockWordsLength = blockWords.length;
              var intermediate = block;
              for (var i2 = 1; i2 < iterations; i2++) {
                intermediate = hmac.finalize(intermediate);
                hmac.reset();
                var intermediateWords = intermediate.words;
                for (var j2 = 0; j2 < blockWordsLength; j2++) {
                  blockWords[j2] ^= intermediateWords[j2];
                }
              }
              derivedKey.concat(block);
              blockIndexWords[0]++;
            }
            derivedKey.sigBytes = keySize * 4;
            return derivedKey;
          }
        });
        C2.PBKDF2 = function(password, salt, cfg) {
          return PBKDF2.create(cfg).compute(password, salt);
        };
      })();
      (function() {
        var C2 = CryptoJS2;
        var C_lib = C2.lib;
        var Base = C_lib.Base;
        var WordArray = C_lib.WordArray;
        var C_algo = C2.algo;
        var MD5 = C_algo.MD5;
        var EvpKDF = C_algo.EvpKDF = Base.extend({
          /**
           * Configuration options.
           *
           * @property {number} keySize The key size in words to generate. Default: 4 (128 bits)
           * @property {Hasher} hasher The hash algorithm to use. Default: MD5
           * @property {number} iterations The number of iterations to perform. Default: 1
           */
          cfg: Base.extend({
            keySize: 128 / 32,
            hasher: MD5,
            iterations: 1
          }),
          /**
           * Initializes a newly created key derivation function.
           *
           * @param {Object} cfg (Optional) The configuration options to use for the derivation.
           *
           * @example
           *
           *     var kdf = CryptoJS.algo.EvpKDF.create();
           *     var kdf = CryptoJS.algo.EvpKDF.create({ keySize: 8 });
           *     var kdf = CryptoJS.algo.EvpKDF.create({ keySize: 8, iterations: 1000 });
           */
          init: function(cfg) {
            this.cfg = this.cfg.extend(cfg);
          },
          /**
           * Derives a key from a password.
           *
           * @param {WordArray|string} password The password.
           * @param {WordArray|string} salt A salt.
           *
           * @return {WordArray} The derived key.
           *
           * @example
           *
           *     var key = kdf.compute(password, salt);
           */
          compute: function(password, salt) {
            var block;
            var cfg = this.cfg;
            var hasher = cfg.hasher.create();
            var derivedKey = WordArray.create();
            var derivedKeyWords = derivedKey.words;
            var keySize = cfg.keySize;
            var iterations = cfg.iterations;
            while (derivedKeyWords.length < keySize) {
              if (block) {
                hasher.update(block);
              }
              block = hasher.update(password).finalize(salt);
              hasher.reset();
              for (var i2 = 1; i2 < iterations; i2++) {
                block = hasher.finalize(block);
                hasher.reset();
              }
              derivedKey.concat(block);
            }
            derivedKey.sigBytes = keySize * 4;
            return derivedKey;
          }
        });
        C2.EvpKDF = function(password, salt, cfg) {
          return EvpKDF.create(cfg).compute(password, salt);
        };
      })();
      CryptoJS2.lib.Cipher || (function(undefined2) {
        var C2 = CryptoJS2;
        var C_lib = C2.lib;
        var Base = C_lib.Base;
        var WordArray = C_lib.WordArray;
        var BufferedBlockAlgorithm = C_lib.BufferedBlockAlgorithm;
        var C_enc = C2.enc;
        var Utf8 = C_enc.Utf8;
        var Base64 = C_enc.Base64;
        var C_algo = C2.algo;
        var EvpKDF = C_algo.EvpKDF;
        var Cipher = C_lib.Cipher = BufferedBlockAlgorithm.extend({
          /**
           * Configuration options.
           *
           * @property {WordArray} iv The IV to use for this operation.
           */
          cfg: Base.extend(),
          /**
           * Creates this cipher in encryption mode.
           *
           * @param {WordArray} key The key.
           * @param {Object} cfg (Optional) The configuration options to use for this operation.
           *
           * @return {Cipher} A cipher instance.
           *
           * @static
           *
           * @example
           *
           *     var cipher = CryptoJS.algo.AES.createEncryptor(keyWordArray, { iv: ivWordArray });
           */
          createEncryptor: function(key2, cfg) {
            return this.create(this._ENC_XFORM_MODE, key2, cfg);
          },
          /**
           * Creates this cipher in decryption mode.
           *
           * @param {WordArray} key The key.
           * @param {Object} cfg (Optional) The configuration options to use for this operation.
           *
           * @return {Cipher} A cipher instance.
           *
           * @static
           *
           * @example
           *
           *     var cipher = CryptoJS.algo.AES.createDecryptor(keyWordArray, { iv: ivWordArray });
           */
          createDecryptor: function(key2, cfg) {
            return this.create(this._DEC_XFORM_MODE, key2, cfg);
          },
          /**
           * Initializes a newly created cipher.
           *
           * @param {number} xformMode Either the encryption or decryption transormation mode constant.
           * @param {WordArray} key The key.
           * @param {Object} cfg (Optional) The configuration options to use for this operation.
           *
           * @example
           *
           *     var cipher = CryptoJS.algo.AES.create(CryptoJS.algo.AES._ENC_XFORM_MODE, keyWordArray, { iv: ivWordArray });
           */
          init: function(xformMode, key2, cfg) {
            this.cfg = this.cfg.extend(cfg);
            this._xformMode = xformMode;
            this._key = key2;
            this.reset();
          },
          /**
           * Resets this cipher to its initial state.
           *
           * @example
           *
           *     cipher.reset();
           */
          reset: function() {
            BufferedBlockAlgorithm.reset.call(this);
            this._doReset();
          },
          /**
           * Adds data to be encrypted or decrypted.
           *
           * @param {WordArray|string} dataUpdate The data to encrypt or decrypt.
           *
           * @return {WordArray} The data after processing.
           *
           * @example
           *
           *     var encrypted = cipher.process('data');
           *     var encrypted = cipher.process(wordArray);
           */
          process: function(dataUpdate) {
            this._append(dataUpdate);
            return this._process();
          },
          /**
           * Finalizes the encryption or decryption process.
           * Note that the finalize operation is effectively a destructive, read-once operation.
           *
           * @param {WordArray|string} dataUpdate The final data to encrypt or decrypt.
           *
           * @return {WordArray} The data after final processing.
           *
           * @example
           *
           *     var encrypted = cipher.finalize();
           *     var encrypted = cipher.finalize('data');
           *     var encrypted = cipher.finalize(wordArray);
           */
          finalize: function(dataUpdate) {
            if (dataUpdate) {
              this._append(dataUpdate);
            }
            var finalProcessedData = this._doFinalize();
            return finalProcessedData;
          },
          keySize: 128 / 32,
          ivSize: 128 / 32,
          _ENC_XFORM_MODE: 1,
          _DEC_XFORM_MODE: 2,
          /**
           * Creates shortcut functions to a cipher's object interface.
           *
           * @param {Cipher} cipher The cipher to create a helper for.
           *
           * @return {Object} An object with encrypt and decrypt shortcut functions.
           *
           * @static
           *
           * @example
           *
           *     var AES = CryptoJS.lib.Cipher._createHelper(CryptoJS.algo.AES);
           */
          _createHelper: /* @__PURE__ */ (function() {
            function selectCipherStrategy(key2) {
              if (typeof key2 == "string") {
                return PasswordBasedCipher;
              } else {
                return SerializableCipher;
              }
            }
            return function(cipher) {
              return {
                encrypt: function(message, key2, cfg) {
                  return selectCipherStrategy(key2).encrypt(cipher, message, key2, cfg);
                },
                decrypt: function(ciphertext, key2, cfg) {
                  return selectCipherStrategy(key2).decrypt(cipher, ciphertext, key2, cfg);
                }
              };
            };
          })()
        });
        var StreamCipher = C_lib.StreamCipher = Cipher.extend({
          _doFinalize: function() {
            var finalProcessedBlocks = this._process(true);
            return finalProcessedBlocks;
          },
          blockSize: 1
        });
        var C_mode = C2.mode = {};
        var BlockCipherMode = C_lib.BlockCipherMode = Base.extend({
          /**
           * Creates this mode for encryption.
           *
           * @param {Cipher} cipher A block cipher instance.
           * @param {Array} iv The IV words.
           *
           * @static
           *
           * @example
           *
           *     var mode = CryptoJS.mode.CBC.createEncryptor(cipher, iv.words);
           */
          createEncryptor: function(cipher, iv2) {
            return this.Encryptor.create(cipher, iv2);
          },
          /**
           * Creates this mode for decryption.
           *
           * @param {Cipher} cipher A block cipher instance.
           * @param {Array} iv The IV words.
           *
           * @static
           *
           * @example
           *
           *     var mode = CryptoJS.mode.CBC.createDecryptor(cipher, iv.words);
           */
          createDecryptor: function(cipher, iv2) {
            return this.Decryptor.create(cipher, iv2);
          },
          /**
           * Initializes a newly created mode.
           *
           * @param {Cipher} cipher A block cipher instance.
           * @param {Array} iv The IV words.
           *
           * @example
           *
           *     var mode = CryptoJS.mode.CBC.Encryptor.create(cipher, iv.words);
           */
          init: function(cipher, iv2) {
            this._cipher = cipher;
            this._iv = iv2;
          }
        });
        var CBC = C_mode.CBC = (function() {
          var CBC2 = BlockCipherMode.extend();
          CBC2.Encryptor = CBC2.extend({
            /**
             * Processes the data block at offset.
             *
             * @param {Array} words The data words to operate on.
             * @param {number} offset The offset where the block starts.
             *
             * @example
             *
             *     mode.processBlock(data.words, offset);
             */
            processBlock: function(words, offset) {
              var cipher = this._cipher;
              var blockSize = cipher.blockSize;
              xorBlock.call(this, words, offset, blockSize);
              cipher.encryptBlock(words, offset);
              this._prevBlock = words.slice(offset, offset + blockSize);
            }
          });
          CBC2.Decryptor = CBC2.extend({
            /**
             * Processes the data block at offset.
             *
             * @param {Array} words The data words to operate on.
             * @param {number} offset The offset where the block starts.
             *
             * @example
             *
             *     mode.processBlock(data.words, offset);
             */
            processBlock: function(words, offset) {
              var cipher = this._cipher;
              var blockSize = cipher.blockSize;
              var thisBlock = words.slice(offset, offset + blockSize);
              cipher.decryptBlock(words, offset);
              xorBlock.call(this, words, offset, blockSize);
              this._prevBlock = thisBlock;
            }
          });
          function xorBlock(words, offset, blockSize) {
            var block;
            var iv2 = this._iv;
            if (iv2) {
              block = iv2;
              this._iv = undefined2;
            } else {
              block = this._prevBlock;
            }
            for (var i2 = 0; i2 < blockSize; i2++) {
              words[offset + i2] ^= block[i2];
            }
          }
          return CBC2;
        })();
        var C_pad = C2.pad = {};
        var Pkcs7 = C_pad.Pkcs7 = {
          /**
           * Pads data using the algorithm defined in PKCS #5/7.
           *
           * @param {WordArray} data The data to pad.
           * @param {number} blockSize The multiple that the data should be padded to.
           *
           * @static
           *
           * @example
           *
           *     CryptoJS.pad.Pkcs7.pad(wordArray, 4);
           */
          pad: function(data, blockSize) {
            var blockSizeBytes = blockSize * 4;
            var nPaddingBytes = blockSizeBytes - data.sigBytes % blockSizeBytes;
            var paddingWord = nPaddingBytes << 24 | nPaddingBytes << 16 | nPaddingBytes << 8 | nPaddingBytes;
            var paddingWords = [];
            for (var i2 = 0; i2 < nPaddingBytes; i2 += 4) {
              paddingWords.push(paddingWord);
            }
            var padding = WordArray.create(paddingWords, nPaddingBytes);
            data.concat(padding);
          },
          /**
           * Unpads data that had been padded using the algorithm defined in PKCS #5/7.
           *
           * @param {WordArray} data The data to unpad.
           *
           * @static
           *
           * @example
           *
           *     CryptoJS.pad.Pkcs7.unpad(wordArray);
           */
          unpad: function(data) {
            var nPaddingBytes = data.words[data.sigBytes - 1 >>> 2] & 255;
            data.sigBytes -= nPaddingBytes;
          }
        };
        var BlockCipher = C_lib.BlockCipher = Cipher.extend({
          /**
           * Configuration options.
           *
           * @property {Mode} mode The block mode to use. Default: CBC
           * @property {Padding} padding The padding strategy to use. Default: Pkcs7
           */
          cfg: Cipher.cfg.extend({
            mode: CBC,
            padding: Pkcs7
          }),
          reset: function() {
            var modeCreator;
            Cipher.reset.call(this);
            var cfg = this.cfg;
            var iv2 = cfg.iv;
            var mode = cfg.mode;
            if (this._xformMode == this._ENC_XFORM_MODE) {
              modeCreator = mode.createEncryptor;
            } else {
              modeCreator = mode.createDecryptor;
              this._minBufferSize = 1;
            }
            if (this._mode && this._mode.__creator == modeCreator) {
              this._mode.init(this, iv2 && iv2.words);
            } else {
              this._mode = modeCreator.call(mode, this, iv2 && iv2.words);
              this._mode.__creator = modeCreator;
            }
          },
          _doProcessBlock: function(words, offset) {
            this._mode.processBlock(words, offset);
          },
          _doFinalize: function() {
            var finalProcessedBlocks;
            var padding = this.cfg.padding;
            if (this._xformMode == this._ENC_XFORM_MODE) {
              padding.pad(this._data, this.blockSize);
              finalProcessedBlocks = this._process(true);
            } else {
              finalProcessedBlocks = this._process(true);
              padding.unpad(finalProcessedBlocks);
            }
            return finalProcessedBlocks;
          },
          blockSize: 128 / 32
        });
        var CipherParams = C_lib.CipherParams = Base.extend({
          /**
           * Initializes a newly created cipher params object.
           *
           * @param {Object} cipherParams An object with any of the possible cipher parameters.
           *
           * @example
           *
           *     var cipherParams = CryptoJS.lib.CipherParams.create({
           *         ciphertext: ciphertextWordArray,
           *         key: keyWordArray,
           *         iv: ivWordArray,
           *         salt: saltWordArray,
           *         algorithm: CryptoJS.algo.AES,
           *         mode: CryptoJS.mode.CBC,
           *         padding: CryptoJS.pad.PKCS7,
           *         blockSize: 4,
           *         formatter: CryptoJS.format.OpenSSL
           *     });
           */
          init: function(cipherParams) {
            this.mixIn(cipherParams);
          },
          /**
           * Converts this cipher params object to a string.
           *
           * @param {Format} formatter (Optional) The formatting strategy to use.
           *
           * @return {string} The stringified cipher params.
           *
           * @throws Error If neither the formatter nor the default formatter is set.
           *
           * @example
           *
           *     var string = cipherParams + '';
           *     var string = cipherParams.toString();
           *     var string = cipherParams.toString(CryptoJS.format.OpenSSL);
           */
          toString: function(formatter) {
            return (formatter || this.formatter).stringify(this);
          }
        });
        var C_format = C2.format = {};
        var OpenSSLFormatter = C_format.OpenSSL = {
          /**
           * Converts a cipher params object to an OpenSSL-compatible string.
           *
           * @param {CipherParams} cipherParams The cipher params object.
           *
           * @return {string} The OpenSSL-compatible string.
           *
           * @static
           *
           * @example
           *
           *     var openSSLString = CryptoJS.format.OpenSSL.stringify(cipherParams);
           */
          stringify: function(cipherParams) {
            var wordArray;
            var ciphertext = cipherParams.ciphertext;
            var salt = cipherParams.salt;
            if (salt) {
              wordArray = WordArray.create([1398893684, 1701076831]).concat(salt).concat(ciphertext);
            } else {
              wordArray = ciphertext;
            }
            return wordArray.toString(Base64);
          },
          /**
           * Converts an OpenSSL-compatible string to a cipher params object.
           *
           * @param {string} openSSLStr The OpenSSL-compatible string.
           *
           * @return {CipherParams} The cipher params object.
           *
           * @static
           *
           * @example
           *
           *     var cipherParams = CryptoJS.format.OpenSSL.parse(openSSLString);
           */
          parse: function(openSSLStr) {
            var salt;
            var ciphertext = Base64.parse(openSSLStr);
            var ciphertextWords = ciphertext.words;
            if (ciphertextWords[0] == 1398893684 && ciphertextWords[1] == 1701076831) {
              salt = WordArray.create(ciphertextWords.slice(2, 4));
              ciphertextWords.splice(0, 4);
              ciphertext.sigBytes -= 16;
            }
            return CipherParams.create({ ciphertext, salt });
          }
        };
        var SerializableCipher = C_lib.SerializableCipher = Base.extend({
          /**
           * Configuration options.
           *
           * @property {Formatter} format The formatting strategy to convert cipher param objects to and from a string. Default: OpenSSL
           */
          cfg: Base.extend({
            format: OpenSSLFormatter
          }),
          /**
           * Encrypts a message.
           *
           * @param {Cipher} cipher The cipher algorithm to use.
           * @param {WordArray|string} message The message to encrypt.
           * @param {WordArray} key The key.
           * @param {Object} cfg (Optional) The configuration options to use for this operation.
           *
           * @return {CipherParams} A cipher params object.
           *
           * @static
           *
           * @example
           *
           *     var ciphertextParams = CryptoJS.lib.SerializableCipher.encrypt(CryptoJS.algo.AES, message, key);
           *     var ciphertextParams = CryptoJS.lib.SerializableCipher.encrypt(CryptoJS.algo.AES, message, key, { iv: iv });
           *     var ciphertextParams = CryptoJS.lib.SerializableCipher.encrypt(CryptoJS.algo.AES, message, key, { iv: iv, format: CryptoJS.format.OpenSSL });
           */
          encrypt: function(cipher, message, key2, cfg) {
            cfg = this.cfg.extend(cfg);
            var encryptor = cipher.createEncryptor(key2, cfg);
            var ciphertext = encryptor.finalize(message);
            var cipherCfg = encryptor.cfg;
            return CipherParams.create({
              ciphertext,
              key: key2,
              iv: cipherCfg.iv,
              algorithm: cipher,
              mode: cipherCfg.mode,
              padding: cipherCfg.padding,
              blockSize: cipher.blockSize,
              formatter: cfg.format
            });
          },
          /**
           * Decrypts serialized ciphertext.
           *
           * @param {Cipher} cipher The cipher algorithm to use.
           * @param {CipherParams|string} ciphertext The ciphertext to decrypt.
           * @param {WordArray} key The key.
           * @param {Object} cfg (Optional) The configuration options to use for this operation.
           *
           * @return {WordArray} The plaintext.
           *
           * @static
           *
           * @example
           *
           *     var plaintext = CryptoJS.lib.SerializableCipher.decrypt(CryptoJS.algo.AES, formattedCiphertext, key, { iv: iv, format: CryptoJS.format.OpenSSL });
           *     var plaintext = CryptoJS.lib.SerializableCipher.decrypt(CryptoJS.algo.AES, ciphertextParams, key, { iv: iv, format: CryptoJS.format.OpenSSL });
           */
          decrypt: function(cipher, ciphertext, key2, cfg) {
            cfg = this.cfg.extend(cfg);
            ciphertext = this._parse(ciphertext, cfg.format);
            var plaintext = cipher.createDecryptor(key2, cfg).finalize(ciphertext.ciphertext);
            return plaintext;
          },
          /**
           * Converts serialized ciphertext to CipherParams,
           * else assumed CipherParams already and returns ciphertext unchanged.
           *
           * @param {CipherParams|string} ciphertext The ciphertext.
           * @param {Formatter} format The formatting strategy to use to parse serialized ciphertext.
           *
           * @return {CipherParams} The unserialized ciphertext.
           *
           * @static
           *
           * @example
           *
           *     var ciphertextParams = CryptoJS.lib.SerializableCipher._parse(ciphertextStringOrParams, format);
           */
          _parse: function(ciphertext, format) {
            if (typeof ciphertext == "string") {
              return format.parse(ciphertext, this);
            } else {
              return ciphertext;
            }
          }
        });
        var C_kdf = C2.kdf = {};
        var OpenSSLKdf = C_kdf.OpenSSL = {
          /**
           * Derives a key and IV from a password.
           *
           * @param {string} password The password to derive from.
           * @param {number} keySize The size in words of the key to generate.
           * @param {number} ivSize The size in words of the IV to generate.
           * @param {WordArray|string} salt (Optional) A 64-bit salt to use. If omitted, a salt will be generated randomly.
           *
           * @return {CipherParams} A cipher params object with the key, IV, and salt.
           *
           * @static
           *
           * @example
           *
           *     var derivedParams = CryptoJS.kdf.OpenSSL.execute('Password', 256/32, 128/32);
           *     var derivedParams = CryptoJS.kdf.OpenSSL.execute('Password', 256/32, 128/32, 'saltsalt');
           */
          execute: function(password, keySize, ivSize, salt) {
            if (!salt) {
              salt = WordArray.random(64 / 8);
            }
            var key2 = EvpKDF.create({ keySize: keySize + ivSize }).compute(password, salt);
            var iv2 = WordArray.create(key2.words.slice(keySize), ivSize * 4);
            key2.sigBytes = keySize * 4;
            return CipherParams.create({ key: key2, iv: iv2, salt });
          }
        };
        var PasswordBasedCipher = C_lib.PasswordBasedCipher = SerializableCipher.extend({
          /**
           * Configuration options.
           *
           * @property {KDF} kdf The key derivation function to use to generate a key and IV from a password. Default: OpenSSL
           */
          cfg: SerializableCipher.cfg.extend({
            kdf: OpenSSLKdf
          }),
          /**
           * Encrypts a message using a password.
           *
           * @param {Cipher} cipher The cipher algorithm to use.
           * @param {WordArray|string} message The message to encrypt.
           * @param {string} password The password.
           * @param {Object} cfg (Optional) The configuration options to use for this operation.
           *
           * @return {CipherParams} A cipher params object.
           *
           * @static
           *
           * @example
           *
           *     var ciphertextParams = CryptoJS.lib.PasswordBasedCipher.encrypt(CryptoJS.algo.AES, message, 'password');
           *     var ciphertextParams = CryptoJS.lib.PasswordBasedCipher.encrypt(CryptoJS.algo.AES, message, 'password', { format: CryptoJS.format.OpenSSL });
           */
          encrypt: function(cipher, message, password, cfg) {
            cfg = this.cfg.extend(cfg);
            var derivedParams = cfg.kdf.execute(password, cipher.keySize, cipher.ivSize);
            cfg.iv = derivedParams.iv;
            var ciphertext = SerializableCipher.encrypt.call(this, cipher, message, derivedParams.key, cfg);
            ciphertext.mixIn(derivedParams);
            return ciphertext;
          },
          /**
           * Decrypts serialized ciphertext using a password.
           *
           * @param {Cipher} cipher The cipher algorithm to use.
           * @param {CipherParams|string} ciphertext The ciphertext to decrypt.
           * @param {string} password The password.
           * @param {Object} cfg (Optional) The configuration options to use for this operation.
           *
           * @return {WordArray} The plaintext.
           *
           * @static
           *
           * @example
           *
           *     var plaintext = CryptoJS.lib.PasswordBasedCipher.decrypt(CryptoJS.algo.AES, formattedCiphertext, 'password', { format: CryptoJS.format.OpenSSL });
           *     var plaintext = CryptoJS.lib.PasswordBasedCipher.decrypt(CryptoJS.algo.AES, ciphertextParams, 'password', { format: CryptoJS.format.OpenSSL });
           */
          decrypt: function(cipher, ciphertext, password, cfg) {
            cfg = this.cfg.extend(cfg);
            ciphertext = this._parse(ciphertext, cfg.format);
            var derivedParams = cfg.kdf.execute(password, cipher.keySize, cipher.ivSize, ciphertext.salt);
            cfg.iv = derivedParams.iv;
            var plaintext = SerializableCipher.decrypt.call(this, cipher, ciphertext, derivedParams.key, cfg);
            return plaintext;
          }
        });
      })();
      CryptoJS2.mode.CFB = (function() {
        var CFB = CryptoJS2.lib.BlockCipherMode.extend();
        CFB.Encryptor = CFB.extend({
          processBlock: function(words, offset) {
            var cipher = this._cipher;
            var blockSize = cipher.blockSize;
            generateKeystreamAndEncrypt.call(this, words, offset, blockSize, cipher);
            this._prevBlock = words.slice(offset, offset + blockSize);
          }
        });
        CFB.Decryptor = CFB.extend({
          processBlock: function(words, offset) {
            var cipher = this._cipher;
            var blockSize = cipher.blockSize;
            var thisBlock = words.slice(offset, offset + blockSize);
            generateKeystreamAndEncrypt.call(this, words, offset, blockSize, cipher);
            this._prevBlock = thisBlock;
          }
        });
        function generateKeystreamAndEncrypt(words, offset, blockSize, cipher) {
          var keystream;
          var iv2 = this._iv;
          if (iv2) {
            keystream = iv2.slice(0);
            this._iv = void 0;
          } else {
            keystream = this._prevBlock;
          }
          cipher.encryptBlock(keystream, 0);
          for (var i2 = 0; i2 < blockSize; i2++) {
            words[offset + i2] ^= keystream[i2];
          }
        }
        return CFB;
      })();
      CryptoJS2.mode.CTR = (function() {
        var CTR = CryptoJS2.lib.BlockCipherMode.extend();
        var Encryptor = CTR.Encryptor = CTR.extend({
          processBlock: function(words, offset) {
            var cipher = this._cipher;
            var blockSize = cipher.blockSize;
            var iv2 = this._iv;
            var counter = this._counter;
            if (iv2) {
              counter = this._counter = iv2.slice(0);
              this._iv = void 0;
            }
            var keystream = counter.slice(0);
            cipher.encryptBlock(keystream, 0);
            counter[blockSize - 1] = counter[blockSize - 1] + 1 | 0;
            for (var i2 = 0; i2 < blockSize; i2++) {
              words[offset + i2] ^= keystream[i2];
            }
          }
        });
        CTR.Decryptor = Encryptor;
        return CTR;
      })();
      CryptoJS2.mode.CTRGladman = (function() {
        var CTRGladman = CryptoJS2.lib.BlockCipherMode.extend();
        function incWord(word) {
          if ((word >> 24 & 255) === 255) {
            var b1 = word >> 16 & 255;
            var b2 = word >> 8 & 255;
            var b3 = word & 255;
            if (b1 === 255) {
              b1 = 0;
              if (b2 === 255) {
                b2 = 0;
                if (b3 === 255) {
                  b3 = 0;
                } else {
                  ++b3;
                }
              } else {
                ++b2;
              }
            } else {
              ++b1;
            }
            word = 0;
            word += b1 << 16;
            word += b2 << 8;
            word += b3;
          } else {
            word += 1 << 24;
          }
          return word;
        }
        function incCounter(counter) {
          if ((counter[0] = incWord(counter[0])) === 0) {
            counter[1] = incWord(counter[1]);
          }
          return counter;
        }
        var Encryptor = CTRGladman.Encryptor = CTRGladman.extend({
          processBlock: function(words, offset) {
            var cipher = this._cipher;
            var blockSize = cipher.blockSize;
            var iv2 = this._iv;
            var counter = this._counter;
            if (iv2) {
              counter = this._counter = iv2.slice(0);
              this._iv = void 0;
            }
            incCounter(counter);
            var keystream = counter.slice(0);
            cipher.encryptBlock(keystream, 0);
            for (var i2 = 0; i2 < blockSize; i2++) {
              words[offset + i2] ^= keystream[i2];
            }
          }
        });
        CTRGladman.Decryptor = Encryptor;
        return CTRGladman;
      })();
      CryptoJS2.mode.OFB = (function() {
        var OFB = CryptoJS2.lib.BlockCipherMode.extend();
        var Encryptor = OFB.Encryptor = OFB.extend({
          processBlock: function(words, offset) {
            var cipher = this._cipher;
            var blockSize = cipher.blockSize;
            var iv2 = this._iv;
            var keystream = this._keystream;
            if (iv2) {
              keystream = this._keystream = iv2.slice(0);
              this._iv = void 0;
            }
            cipher.encryptBlock(keystream, 0);
            for (var i2 = 0; i2 < blockSize; i2++) {
              words[offset + i2] ^= keystream[i2];
            }
          }
        });
        OFB.Decryptor = Encryptor;
        return OFB;
      })();
      CryptoJS2.mode.ECB = (function() {
        var ECB = CryptoJS2.lib.BlockCipherMode.extend();
        ECB.Encryptor = ECB.extend({
          processBlock: function(words, offset) {
            this._cipher.encryptBlock(words, offset);
          }
        });
        ECB.Decryptor = ECB.extend({
          processBlock: function(words, offset) {
            this._cipher.decryptBlock(words, offset);
          }
        });
        return ECB;
      })();
      CryptoJS2.pad.AnsiX923 = {
        pad: function(data, blockSize) {
          var dataSigBytes = data.sigBytes;
          var blockSizeBytes = blockSize * 4;
          var nPaddingBytes = blockSizeBytes - dataSigBytes % blockSizeBytes;
          var lastBytePos = dataSigBytes + nPaddingBytes - 1;
          data.clamp();
          data.words[lastBytePos >>> 2] |= nPaddingBytes << 24 - lastBytePos % 4 * 8;
          data.sigBytes += nPaddingBytes;
        },
        unpad: function(data) {
          var nPaddingBytes = data.words[data.sigBytes - 1 >>> 2] & 255;
          data.sigBytes -= nPaddingBytes;
        }
      };
      CryptoJS2.pad.Iso10126 = {
        pad: function(data, blockSize) {
          var blockSizeBytes = blockSize * 4;
          var nPaddingBytes = blockSizeBytes - data.sigBytes % blockSizeBytes;
          data.concat(CryptoJS2.lib.WordArray.random(nPaddingBytes - 1)).concat(CryptoJS2.lib.WordArray.create([nPaddingBytes << 24], 1));
        },
        unpad: function(data) {
          var nPaddingBytes = data.words[data.sigBytes - 1 >>> 2] & 255;
          data.sigBytes -= nPaddingBytes;
        }
      };
      CryptoJS2.pad.Iso97971 = {
        pad: function(data, blockSize) {
          data.concat(CryptoJS2.lib.WordArray.create([2147483648], 1));
          CryptoJS2.pad.ZeroPadding.pad(data, blockSize);
        },
        unpad: function(data) {
          CryptoJS2.pad.ZeroPadding.unpad(data);
          data.sigBytes--;
        }
      };
      CryptoJS2.pad.ZeroPadding = {
        pad: function(data, blockSize) {
          var blockSizeBytes = blockSize * 4;
          data.clamp();
          data.sigBytes += blockSizeBytes - (data.sigBytes % blockSizeBytes || blockSizeBytes);
        },
        unpad: function(data) {
          var dataWords = data.words;
          var i2 = data.sigBytes - 1;
          for (var i2 = data.sigBytes - 1; i2 >= 0; i2--) {
            if (dataWords[i2 >>> 2] >>> 24 - i2 % 4 * 8 & 255) {
              data.sigBytes = i2 + 1;
              break;
            }
          }
        }
      };
      CryptoJS2.pad.NoPadding = {
        pad: function() {
        },
        unpad: function() {
        }
      };
      (function(undefined2) {
        var C2 = CryptoJS2;
        var C_lib = C2.lib;
        var CipherParams = C_lib.CipherParams;
        var C_enc = C2.enc;
        var Hex = C_enc.Hex;
        var C_format = C2.format;
        var HexFormatter = C_format.Hex = {
          /**
           * Converts the ciphertext of a cipher params object to a hexadecimally encoded string.
           *
           * @param {CipherParams} cipherParams The cipher params object.
           *
           * @return {string} The hexadecimally encoded string.
           *
           * @static
           *
           * @example
           *
           *     var hexString = CryptoJS.format.Hex.stringify(cipherParams);
           */
          stringify: function(cipherParams) {
            return cipherParams.ciphertext.toString(Hex);
          },
          /**
           * Converts a hexadecimally encoded ciphertext string to a cipher params object.
           *
           * @param {string} input The hexadecimally encoded string.
           *
           * @return {CipherParams} The cipher params object.
           *
           * @static
           *
           * @example
           *
           *     var cipherParams = CryptoJS.format.Hex.parse(hexString);
           */
          parse: function(input2) {
            var ciphertext = Hex.parse(input2);
            return CipherParams.create({ ciphertext });
          }
        };
      })();
      (function() {
        var C2 = CryptoJS2;
        var C_lib = C2.lib;
        var BlockCipher = C_lib.BlockCipher;
        var C_algo = C2.algo;
        var SBOX = [];
        var INV_SBOX = [];
        var SUB_MIX_0 = [];
        var SUB_MIX_1 = [];
        var SUB_MIX_2 = [];
        var SUB_MIX_3 = [];
        var INV_SUB_MIX_0 = [];
        var INV_SUB_MIX_1 = [];
        var INV_SUB_MIX_2 = [];
        var INV_SUB_MIX_3 = [];
        (function() {
          var d3 = [];
          for (var i2 = 0; i2 < 256; i2++) {
            if (i2 < 128) {
              d3[i2] = i2 << 1;
            } else {
              d3[i2] = i2 << 1 ^ 283;
            }
          }
          var x2 = 0;
          var xi2 = 0;
          for (var i2 = 0; i2 < 256; i2++) {
            var sx = xi2 ^ xi2 << 1 ^ xi2 << 2 ^ xi2 << 3 ^ xi2 << 4;
            sx = sx >>> 8 ^ sx & 255 ^ 99;
            SBOX[x2] = sx;
            INV_SBOX[sx] = x2;
            var x22 = d3[x2];
            var x4 = d3[x22];
            var x8 = d3[x4];
            var t3 = d3[sx] * 257 ^ sx * 16843008;
            SUB_MIX_0[x2] = t3 << 24 | t3 >>> 8;
            SUB_MIX_1[x2] = t3 << 16 | t3 >>> 16;
            SUB_MIX_2[x2] = t3 << 8 | t3 >>> 24;
            SUB_MIX_3[x2] = t3;
            var t3 = x8 * 16843009 ^ x4 * 65537 ^ x22 * 257 ^ x2 * 16843008;
            INV_SUB_MIX_0[sx] = t3 << 24 | t3 >>> 8;
            INV_SUB_MIX_1[sx] = t3 << 16 | t3 >>> 16;
            INV_SUB_MIX_2[sx] = t3 << 8 | t3 >>> 24;
            INV_SUB_MIX_3[sx] = t3;
            if (!x2) {
              x2 = xi2 = 1;
            } else {
              x2 = x22 ^ d3[d3[d3[x8 ^ x22]]];
              xi2 ^= d3[d3[xi2]];
            }
          }
        })();
        var RCON = [0, 1, 2, 4, 8, 16, 32, 64, 128, 27, 54];
        var AES = C_algo.AES = BlockCipher.extend({
          _doReset: function() {
            var t3;
            if (this._nRounds && this._keyPriorReset === this._key) {
              return;
            }
            var key2 = this._keyPriorReset = this._key;
            var keyWords = key2.words;
            var keySize = key2.sigBytes / 4;
            var nRounds = this._nRounds = keySize + 6;
            var ksRows = (nRounds + 1) * 4;
            var keySchedule = this._keySchedule = [];
            for (var ksRow = 0; ksRow < ksRows; ksRow++) {
              if (ksRow < keySize) {
                keySchedule[ksRow] = keyWords[ksRow];
              } else {
                t3 = keySchedule[ksRow - 1];
                if (!(ksRow % keySize)) {
                  t3 = t3 << 8 | t3 >>> 24;
                  t3 = SBOX[t3 >>> 24] << 24 | SBOX[t3 >>> 16 & 255] << 16 | SBOX[t3 >>> 8 & 255] << 8 | SBOX[t3 & 255];
                  t3 ^= RCON[ksRow / keySize | 0] << 24;
                } else if (keySize > 6 && ksRow % keySize == 4) {
                  t3 = SBOX[t3 >>> 24] << 24 | SBOX[t3 >>> 16 & 255] << 16 | SBOX[t3 >>> 8 & 255] << 8 | SBOX[t3 & 255];
                }
                keySchedule[ksRow] = keySchedule[ksRow - keySize] ^ t3;
              }
            }
            var invKeySchedule = this._invKeySchedule = [];
            for (var invKsRow = 0; invKsRow < ksRows; invKsRow++) {
              var ksRow = ksRows - invKsRow;
              if (invKsRow % 4) {
                var t3 = keySchedule[ksRow];
              } else {
                var t3 = keySchedule[ksRow - 4];
              }
              if (invKsRow < 4 || ksRow <= 4) {
                invKeySchedule[invKsRow] = t3;
              } else {
                invKeySchedule[invKsRow] = INV_SUB_MIX_0[SBOX[t3 >>> 24]] ^ INV_SUB_MIX_1[SBOX[t3 >>> 16 & 255]] ^ INV_SUB_MIX_2[SBOX[t3 >>> 8 & 255]] ^ INV_SUB_MIX_3[SBOX[t3 & 255]];
              }
            }
          },
          encryptBlock: function(M2, offset) {
            this._doCryptBlock(M2, offset, this._keySchedule, SUB_MIX_0, SUB_MIX_1, SUB_MIX_2, SUB_MIX_3, SBOX);
          },
          decryptBlock: function(M2, offset) {
            var t3 = M2[offset + 1];
            M2[offset + 1] = M2[offset + 3];
            M2[offset + 3] = t3;
            this._doCryptBlock(M2, offset, this._invKeySchedule, INV_SUB_MIX_0, INV_SUB_MIX_1, INV_SUB_MIX_2, INV_SUB_MIX_3, INV_SBOX);
            var t3 = M2[offset + 1];
            M2[offset + 1] = M2[offset + 3];
            M2[offset + 3] = t3;
          },
          _doCryptBlock: function(M2, offset, keySchedule, SUB_MIX_02, SUB_MIX_12, SUB_MIX_22, SUB_MIX_32, SBOX2) {
            var nRounds = this._nRounds;
            var s0 = M2[offset] ^ keySchedule[0];
            var s1 = M2[offset + 1] ^ keySchedule[1];
            var s2 = M2[offset + 2] ^ keySchedule[2];
            var s3 = M2[offset + 3] ^ keySchedule[3];
            var ksRow = 4;
            for (var round = 1; round < nRounds; round++) {
              var t0 = SUB_MIX_02[s0 >>> 24] ^ SUB_MIX_12[s1 >>> 16 & 255] ^ SUB_MIX_22[s2 >>> 8 & 255] ^ SUB_MIX_32[s3 & 255] ^ keySchedule[ksRow++];
              var t12 = SUB_MIX_02[s1 >>> 24] ^ SUB_MIX_12[s2 >>> 16 & 255] ^ SUB_MIX_22[s3 >>> 8 & 255] ^ SUB_MIX_32[s0 & 255] ^ keySchedule[ksRow++];
              var t22 = SUB_MIX_02[s2 >>> 24] ^ SUB_MIX_12[s3 >>> 16 & 255] ^ SUB_MIX_22[s0 >>> 8 & 255] ^ SUB_MIX_32[s1 & 255] ^ keySchedule[ksRow++];
              var t3 = SUB_MIX_02[s3 >>> 24] ^ SUB_MIX_12[s0 >>> 16 & 255] ^ SUB_MIX_22[s1 >>> 8 & 255] ^ SUB_MIX_32[s2 & 255] ^ keySchedule[ksRow++];
              s0 = t0;
              s1 = t12;
              s2 = t22;
              s3 = t3;
            }
            var t0 = (SBOX2[s0 >>> 24] << 24 | SBOX2[s1 >>> 16 & 255] << 16 | SBOX2[s2 >>> 8 & 255] << 8 | SBOX2[s3 & 255]) ^ keySchedule[ksRow++];
            var t12 = (SBOX2[s1 >>> 24] << 24 | SBOX2[s2 >>> 16 & 255] << 16 | SBOX2[s3 >>> 8 & 255] << 8 | SBOX2[s0 & 255]) ^ keySchedule[ksRow++];
            var t22 = (SBOX2[s2 >>> 24] << 24 | SBOX2[s3 >>> 16 & 255] << 16 | SBOX2[s0 >>> 8 & 255] << 8 | SBOX2[s1 & 255]) ^ keySchedule[ksRow++];
            var t3 = (SBOX2[s3 >>> 24] << 24 | SBOX2[s0 >>> 16 & 255] << 16 | SBOX2[s1 >>> 8 & 255] << 8 | SBOX2[s2 & 255]) ^ keySchedule[ksRow++];
            M2[offset] = t0;
            M2[offset + 1] = t12;
            M2[offset + 2] = t22;
            M2[offset + 3] = t3;
          },
          keySize: 256 / 32
        });
        C2.AES = BlockCipher._createHelper(AES);
      })();
      (function() {
        var C2 = CryptoJS2;
        var C_lib = C2.lib;
        var WordArray = C_lib.WordArray;
        var BlockCipher = C_lib.BlockCipher;
        var C_algo = C2.algo;
        var PC1 = [
          57,
          49,
          41,
          33,
          25,
          17,
          9,
          1,
          58,
          50,
          42,
          34,
          26,
          18,
          10,
          2,
          59,
          51,
          43,
          35,
          27,
          19,
          11,
          3,
          60,
          52,
          44,
          36,
          63,
          55,
          47,
          39,
          31,
          23,
          15,
          7,
          62,
          54,
          46,
          38,
          30,
          22,
          14,
          6,
          61,
          53,
          45,
          37,
          29,
          21,
          13,
          5,
          28,
          20,
          12,
          4
        ];
        var PC2 = [
          14,
          17,
          11,
          24,
          1,
          5,
          3,
          28,
          15,
          6,
          21,
          10,
          23,
          19,
          12,
          4,
          26,
          8,
          16,
          7,
          27,
          20,
          13,
          2,
          41,
          52,
          31,
          37,
          47,
          55,
          30,
          40,
          51,
          45,
          33,
          48,
          44,
          49,
          39,
          56,
          34,
          53,
          46,
          42,
          50,
          36,
          29,
          32
        ];
        var BIT_SHIFTS = [1, 2, 4, 6, 8, 10, 12, 14, 15, 17, 19, 21, 23, 25, 27, 28];
        var SBOX_P = [
          {
            0: 8421888,
            268435456: 32768,
            536870912: 8421378,
            805306368: 2,
            1073741824: 512,
            1342177280: 8421890,
            1610612736: 8389122,
            1879048192: 8388608,
            2147483648: 514,
            2415919104: 8389120,
            2684354560: 33280,
            2952790016: 8421376,
            3221225472: 32770,
            3489660928: 8388610,
            3758096384: 0,
            4026531840: 33282,
            134217728: 0,
            402653184: 8421890,
            671088640: 33282,
            939524096: 32768,
            1207959552: 8421888,
            1476395008: 512,
            1744830464: 8421378,
            2013265920: 2,
            2281701376: 8389120,
            2550136832: 33280,
            2818572288: 8421376,
            3087007744: 8389122,
            3355443200: 8388610,
            3623878656: 32770,
            3892314112: 514,
            4160749568: 8388608,
            1: 32768,
            268435457: 2,
            536870913: 8421888,
            805306369: 8388608,
            1073741825: 8421378,
            1342177281: 33280,
            1610612737: 512,
            1879048193: 8389122,
            2147483649: 8421890,
            2415919105: 8421376,
            2684354561: 8388610,
            2952790017: 33282,
            3221225473: 514,
            3489660929: 8389120,
            3758096385: 32770,
            4026531841: 0,
            134217729: 8421890,
            402653185: 8421376,
            671088641: 8388608,
            939524097: 512,
            1207959553: 32768,
            1476395009: 8388610,
            1744830465: 2,
            2013265921: 33282,
            2281701377: 32770,
            2550136833: 8389122,
            2818572289: 514,
            3087007745: 8421888,
            3355443201: 8389120,
            3623878657: 0,
            3892314113: 33280,
            4160749569: 8421378
          },
          {
            0: 1074282512,
            16777216: 16384,
            33554432: 524288,
            50331648: 1074266128,
            67108864: 1073741840,
            83886080: 1074282496,
            100663296: 1073758208,
            117440512: 16,
            134217728: 540672,
            150994944: 1073758224,
            167772160: 1073741824,
            184549376: 540688,
            201326592: 524304,
            218103808: 0,
            234881024: 16400,
            251658240: 1074266112,
            8388608: 1073758208,
            25165824: 540688,
            41943040: 16,
            58720256: 1073758224,
            75497472: 1074282512,
            92274688: 1073741824,
            109051904: 524288,
            125829120: 1074266128,
            142606336: 524304,
            159383552: 0,
            176160768: 16384,
            192937984: 1074266112,
            209715200: 1073741840,
            226492416: 540672,
            243269632: 1074282496,
            260046848: 16400,
            268435456: 0,
            285212672: 1074266128,
            301989888: 1073758224,
            318767104: 1074282496,
            335544320: 1074266112,
            352321536: 16,
            369098752: 540688,
            385875968: 16384,
            402653184: 16400,
            419430400: 524288,
            436207616: 524304,
            452984832: 1073741840,
            469762048: 540672,
            486539264: 1073758208,
            503316480: 1073741824,
            520093696: 1074282512,
            276824064: 540688,
            293601280: 524288,
            310378496: 1074266112,
            327155712: 16384,
            343932928: 1073758208,
            360710144: 1074282512,
            377487360: 16,
            394264576: 1073741824,
            411041792: 1074282496,
            427819008: 1073741840,
            444596224: 1073758224,
            461373440: 524304,
            478150656: 0,
            494927872: 16400,
            511705088: 1074266128,
            528482304: 540672
          },
          {
            0: 260,
            1048576: 0,
            2097152: 67109120,
            3145728: 65796,
            4194304: 65540,
            5242880: 67108868,
            6291456: 67174660,
            7340032: 67174400,
            8388608: 67108864,
            9437184: 67174656,
            10485760: 65792,
            11534336: 67174404,
            12582912: 67109124,
            13631488: 65536,
            14680064: 4,
            15728640: 256,
            524288: 67174656,
            1572864: 67174404,
            2621440: 0,
            3670016: 67109120,
            4718592: 67108868,
            5767168: 65536,
            6815744: 65540,
            7864320: 260,
            8912896: 4,
            9961472: 256,
            11010048: 67174400,
            12058624: 65796,
            13107200: 65792,
            14155776: 67109124,
            15204352: 67174660,
            16252928: 67108864,
            16777216: 67174656,
            17825792: 65540,
            18874368: 65536,
            19922944: 67109120,
            20971520: 256,
            22020096: 67174660,
            23068672: 67108868,
            24117248: 0,
            25165824: 67109124,
            26214400: 67108864,
            27262976: 4,
            28311552: 65792,
            29360128: 67174400,
            30408704: 260,
            31457280: 65796,
            32505856: 67174404,
            17301504: 67108864,
            18350080: 260,
            19398656: 67174656,
            20447232: 0,
            21495808: 65540,
            22544384: 67109120,
            23592960: 256,
            24641536: 67174404,
            25690112: 65536,
            26738688: 67174660,
            27787264: 65796,
            28835840: 67108868,
            29884416: 67109124,
            30932992: 67174400,
            31981568: 4,
            33030144: 65792
          },
          {
            0: 2151682048,
            65536: 2147487808,
            131072: 4198464,
            196608: 2151677952,
            262144: 0,
            327680: 4198400,
            393216: 2147483712,
            458752: 4194368,
            524288: 2147483648,
            589824: 4194304,
            655360: 64,
            720896: 2147487744,
            786432: 2151678016,
            851968: 4160,
            917504: 4096,
            983040: 2151682112,
            32768: 2147487808,
            98304: 64,
            163840: 2151678016,
            229376: 2147487744,
            294912: 4198400,
            360448: 2151682112,
            425984: 0,
            491520: 2151677952,
            557056: 4096,
            622592: 2151682048,
            688128: 4194304,
            753664: 4160,
            819200: 2147483648,
            884736: 4194368,
            950272: 4198464,
            1015808: 2147483712,
            1048576: 4194368,
            1114112: 4198400,
            1179648: 2147483712,
            1245184: 0,
            1310720: 4160,
            1376256: 2151678016,
            1441792: 2151682048,
            1507328: 2147487808,
            1572864: 2151682112,
            1638400: 2147483648,
            1703936: 2151677952,
            1769472: 4198464,
            1835008: 2147487744,
            1900544: 4194304,
            1966080: 64,
            2031616: 4096,
            1081344: 2151677952,
            1146880: 2151682112,
            1212416: 0,
            1277952: 4198400,
            1343488: 4194368,
            1409024: 2147483648,
            1474560: 2147487808,
            1540096: 64,
            1605632: 2147483712,
            1671168: 4096,
            1736704: 2147487744,
            1802240: 2151678016,
            1867776: 4160,
            1933312: 2151682048,
            1998848: 4194304,
            2064384: 4198464
          },
          {
            0: 128,
            4096: 17039360,
            8192: 262144,
            12288: 536870912,
            16384: 537133184,
            20480: 16777344,
            24576: 553648256,
            28672: 262272,
            32768: 16777216,
            36864: 537133056,
            40960: 536871040,
            45056: 553910400,
            49152: 553910272,
            53248: 0,
            57344: 17039488,
            61440: 553648128,
            2048: 17039488,
            6144: 553648256,
            10240: 128,
            14336: 17039360,
            18432: 262144,
            22528: 537133184,
            26624: 553910272,
            30720: 536870912,
            34816: 537133056,
            38912: 0,
            43008: 553910400,
            47104: 16777344,
            51200: 536871040,
            55296: 553648128,
            59392: 16777216,
            63488: 262272,
            65536: 262144,
            69632: 128,
            73728: 536870912,
            77824: 553648256,
            81920: 16777344,
            86016: 553910272,
            90112: 537133184,
            94208: 16777216,
            98304: 553910400,
            102400: 553648128,
            106496: 17039360,
            110592: 537133056,
            114688: 262272,
            118784: 536871040,
            122880: 0,
            126976: 17039488,
            67584: 553648256,
            71680: 16777216,
            75776: 17039360,
            79872: 537133184,
            83968: 536870912,
            88064: 17039488,
            92160: 128,
            96256: 553910272,
            100352: 262272,
            104448: 553910400,
            108544: 0,
            112640: 553648128,
            116736: 16777344,
            120832: 262144,
            124928: 537133056,
            129024: 536871040
          },
          {
            0: 268435464,
            256: 8192,
            512: 270532608,
            768: 270540808,
            1024: 268443648,
            1280: 2097152,
            1536: 2097160,
            1792: 268435456,
            2048: 0,
            2304: 268443656,
            2560: 2105344,
            2816: 8,
            3072: 270532616,
            3328: 2105352,
            3584: 8200,
            3840: 270540800,
            128: 270532608,
            384: 270540808,
            640: 8,
            896: 2097152,
            1152: 2105352,
            1408: 268435464,
            1664: 268443648,
            1920: 8200,
            2176: 2097160,
            2432: 8192,
            2688: 268443656,
            2944: 270532616,
            3200: 0,
            3456: 270540800,
            3712: 2105344,
            3968: 268435456,
            4096: 268443648,
            4352: 270532616,
            4608: 270540808,
            4864: 8200,
            5120: 2097152,
            5376: 268435456,
            5632: 268435464,
            5888: 2105344,
            6144: 2105352,
            6400: 0,
            6656: 8,
            6912: 270532608,
            7168: 8192,
            7424: 268443656,
            7680: 270540800,
            7936: 2097160,
            4224: 8,
            4480: 2105344,
            4736: 2097152,
            4992: 268435464,
            5248: 268443648,
            5504: 8200,
            5760: 270540808,
            6016: 270532608,
            6272: 270540800,
            6528: 270532616,
            6784: 8192,
            7040: 2105352,
            7296: 2097160,
            7552: 0,
            7808: 268435456,
            8064: 268443656
          },
          {
            0: 1048576,
            16: 33555457,
            32: 1024,
            48: 1049601,
            64: 34604033,
            80: 0,
            96: 1,
            112: 34603009,
            128: 33555456,
            144: 1048577,
            160: 33554433,
            176: 34604032,
            192: 34603008,
            208: 1025,
            224: 1049600,
            240: 33554432,
            8: 34603009,
            24: 0,
            40: 33555457,
            56: 34604032,
            72: 1048576,
            88: 33554433,
            104: 33554432,
            120: 1025,
            136: 1049601,
            152: 33555456,
            168: 34603008,
            184: 1048577,
            200: 1024,
            216: 34604033,
            232: 1,
            248: 1049600,
            256: 33554432,
            272: 1048576,
            288: 33555457,
            304: 34603009,
            320: 1048577,
            336: 33555456,
            352: 34604032,
            368: 1049601,
            384: 1025,
            400: 34604033,
            416: 1049600,
            432: 1,
            448: 0,
            464: 34603008,
            480: 33554433,
            496: 1024,
            264: 1049600,
            280: 33555457,
            296: 34603009,
            312: 1,
            328: 33554432,
            344: 1048576,
            360: 1025,
            376: 34604032,
            392: 33554433,
            408: 34603008,
            424: 0,
            440: 34604033,
            456: 1049601,
            472: 1024,
            488: 33555456,
            504: 1048577
          },
          {
            0: 134219808,
            1: 131072,
            2: 134217728,
            3: 32,
            4: 131104,
            5: 134350880,
            6: 134350848,
            7: 2048,
            8: 134348800,
            9: 134219776,
            10: 133120,
            11: 134348832,
            12: 2080,
            13: 0,
            14: 134217760,
            15: 133152,
            2147483648: 2048,
            2147483649: 134350880,
            2147483650: 134219808,
            2147483651: 134217728,
            2147483652: 134348800,
            2147483653: 133120,
            2147483654: 133152,
            2147483655: 32,
            2147483656: 134217760,
            2147483657: 2080,
            2147483658: 131104,
            2147483659: 134350848,
            2147483660: 0,
            2147483661: 134348832,
            2147483662: 134219776,
            2147483663: 131072,
            16: 133152,
            17: 134350848,
            18: 32,
            19: 2048,
            20: 134219776,
            21: 134217760,
            22: 134348832,
            23: 131072,
            24: 0,
            25: 131104,
            26: 134348800,
            27: 134219808,
            28: 134350880,
            29: 133120,
            30: 2080,
            31: 134217728,
            2147483664: 131072,
            2147483665: 2048,
            2147483666: 134348832,
            2147483667: 133152,
            2147483668: 32,
            2147483669: 134348800,
            2147483670: 134217728,
            2147483671: 134219808,
            2147483672: 134350880,
            2147483673: 134217760,
            2147483674: 134219776,
            2147483675: 0,
            2147483676: 133120,
            2147483677: 2080,
            2147483678: 131104,
            2147483679: 134350848
          }
        ];
        var SBOX_MASK = [
          4160749569,
          528482304,
          33030144,
          2064384,
          129024,
          8064,
          504,
          2147483679
        ];
        var DES = C_algo.DES = BlockCipher.extend({
          _doReset: function() {
            var key2 = this._key;
            var keyWords = key2.words;
            var keyBits = [];
            for (var i2 = 0; i2 < 56; i2++) {
              var keyBitPos = PC1[i2] - 1;
              keyBits[i2] = keyWords[keyBitPos >>> 5] >>> 31 - keyBitPos % 32 & 1;
            }
            var subKeys = this._subKeys = [];
            for (var nSubKey = 0; nSubKey < 16; nSubKey++) {
              var subKey = subKeys[nSubKey] = [];
              var bitShift = BIT_SHIFTS[nSubKey];
              for (var i2 = 0; i2 < 24; i2++) {
                subKey[i2 / 6 | 0] |= keyBits[(PC2[i2] - 1 + bitShift) % 28] << 31 - i2 % 6;
                subKey[4 + (i2 / 6 | 0)] |= keyBits[28 + (PC2[i2 + 24] - 1 + bitShift) % 28] << 31 - i2 % 6;
              }
              subKey[0] = subKey[0] << 1 | subKey[0] >>> 31;
              for (var i2 = 1; i2 < 7; i2++) {
                subKey[i2] = subKey[i2] >>> (i2 - 1) * 4 + 3;
              }
              subKey[7] = subKey[7] << 5 | subKey[7] >>> 27;
            }
            var invSubKeys = this._invSubKeys = [];
            for (var i2 = 0; i2 < 16; i2++) {
              invSubKeys[i2] = subKeys[15 - i2];
            }
          },
          encryptBlock: function(M2, offset) {
            this._doCryptBlock(M2, offset, this._subKeys);
          },
          decryptBlock: function(M2, offset) {
            this._doCryptBlock(M2, offset, this._invSubKeys);
          },
          _doCryptBlock: function(M2, offset, subKeys) {
            this._lBlock = M2[offset];
            this._rBlock = M2[offset + 1];
            exchangeLR.call(this, 4, 252645135);
            exchangeLR.call(this, 16, 65535);
            exchangeRL.call(this, 2, 858993459);
            exchangeRL.call(this, 8, 16711935);
            exchangeLR.call(this, 1, 1431655765);
            for (var round = 0; round < 16; round++) {
              var subKey = subKeys[round];
              var lBlock = this._lBlock;
              var rBlock = this._rBlock;
              var f2 = 0;
              for (var i2 = 0; i2 < 8; i2++) {
                f2 |= SBOX_P[i2][((rBlock ^ subKey[i2]) & SBOX_MASK[i2]) >>> 0];
              }
              this._lBlock = rBlock;
              this._rBlock = lBlock ^ f2;
            }
            var t3 = this._lBlock;
            this._lBlock = this._rBlock;
            this._rBlock = t3;
            exchangeLR.call(this, 1, 1431655765);
            exchangeRL.call(this, 8, 16711935);
            exchangeRL.call(this, 2, 858993459);
            exchangeLR.call(this, 16, 65535);
            exchangeLR.call(this, 4, 252645135);
            M2[offset] = this._lBlock;
            M2[offset + 1] = this._rBlock;
          },
          keySize: 64 / 32,
          ivSize: 64 / 32,
          blockSize: 64 / 32
        });
        function exchangeLR(offset, mask) {
          var t3 = (this._lBlock >>> offset ^ this._rBlock) & mask;
          this._rBlock ^= t3;
          this._lBlock ^= t3 << offset;
        }
        function exchangeRL(offset, mask) {
          var t3 = (this._rBlock >>> offset ^ this._lBlock) & mask;
          this._lBlock ^= t3;
          this._rBlock ^= t3 << offset;
        }
        C2.DES = BlockCipher._createHelper(DES);
        var TripleDES = C_algo.TripleDES = BlockCipher.extend({
          _doReset: function() {
            var key2 = this._key;
            var keyWords = key2.words;
            if (keyWords.length !== 2 && keyWords.length !== 4 && keyWords.length < 6) {
              throw new Error("Invalid key length - 3DES requires the key length to be 64, 128, 192 or >192.");
            }
            var key1 = keyWords.slice(0, 2);
            var key22 = keyWords.length < 4 ? keyWords.slice(0, 2) : keyWords.slice(2, 4);
            var key3 = keyWords.length < 6 ? keyWords.slice(0, 2) : keyWords.slice(4, 6);
            this._des1 = DES.createEncryptor(WordArray.create(key1));
            this._des2 = DES.createEncryptor(WordArray.create(key22));
            this._des3 = DES.createEncryptor(WordArray.create(key3));
          },
          encryptBlock: function(M2, offset) {
            this._des1.encryptBlock(M2, offset);
            this._des2.decryptBlock(M2, offset);
            this._des3.encryptBlock(M2, offset);
          },
          decryptBlock: function(M2, offset) {
            this._des3.decryptBlock(M2, offset);
            this._des2.encryptBlock(M2, offset);
            this._des1.decryptBlock(M2, offset);
          },
          keySize: 192 / 32,
          ivSize: 64 / 32,
          blockSize: 64 / 32
        });
        C2.TripleDES = BlockCipher._createHelper(TripleDES);
      })();
      (function() {
        var C2 = CryptoJS2;
        var C_lib = C2.lib;
        var StreamCipher = C_lib.StreamCipher;
        var C_algo = C2.algo;
        var RC4 = C_algo.RC4 = StreamCipher.extend({
          _doReset: function() {
            var key2 = this._key;
            var keyWords = key2.words;
            var keySigBytes = key2.sigBytes;
            var S2 = this._S = [];
            for (var i2 = 0; i2 < 256; i2++) {
              S2[i2] = i2;
            }
            for (var i2 = 0, j2 = 0; i2 < 256; i2++) {
              var keyByteIndex = i2 % keySigBytes;
              var keyByte = keyWords[keyByteIndex >>> 2] >>> 24 - keyByteIndex % 4 * 8 & 255;
              j2 = (j2 + S2[i2] + keyByte) % 256;
              var t3 = S2[i2];
              S2[i2] = S2[j2];
              S2[j2] = t3;
            }
            this._i = this._j = 0;
          },
          _doProcessBlock: function(M2, offset) {
            M2[offset] ^= generateKeystreamWord.call(this);
          },
          keySize: 256 / 32,
          ivSize: 0
        });
        function generateKeystreamWord() {
          var S2 = this._S;
          var i2 = this._i;
          var j2 = this._j;
          var keystreamWord = 0;
          for (var n2 = 0; n2 < 4; n2++) {
            i2 = (i2 + 1) % 256;
            j2 = (j2 + S2[i2]) % 256;
            var t3 = S2[i2];
            S2[i2] = S2[j2];
            S2[j2] = t3;
            keystreamWord |= S2[(S2[i2] + S2[j2]) % 256] << 24 - n2 * 8;
          }
          this._i = i2;
          this._j = j2;
          return keystreamWord;
        }
        C2.RC4 = StreamCipher._createHelper(RC4);
        var RC4Drop = C_algo.RC4Drop = RC4.extend({
          /**
           * Configuration options.
           *
           * @property {number} drop The number of keystream words to drop. Default 192
           */
          cfg: RC4.cfg.extend({
            drop: 192
          }),
          _doReset: function() {
            RC4._doReset.call(this);
            for (var i2 = this.cfg.drop; i2 > 0; i2--) {
              generateKeystreamWord.call(this);
            }
          }
        });
        C2.RC4Drop = StreamCipher._createHelper(RC4Drop);
      })();
      (function() {
        var C2 = CryptoJS2;
        var C_lib = C2.lib;
        var StreamCipher = C_lib.StreamCipher;
        var C_algo = C2.algo;
        var S2 = [];
        var C_ = [];
        var G2 = [];
        var Rabbit = C_algo.Rabbit = StreamCipher.extend({
          _doReset: function() {
            var K2 = this._key.words;
            var iv2 = this.cfg.iv;
            for (var i2 = 0; i2 < 4; i2++) {
              K2[i2] = (K2[i2] << 8 | K2[i2] >>> 24) & 16711935 | (K2[i2] << 24 | K2[i2] >>> 8) & 4278255360;
            }
            var X2 = this._X = [
              K2[0],
              K2[3] << 16 | K2[2] >>> 16,
              K2[1],
              K2[0] << 16 | K2[3] >>> 16,
              K2[2],
              K2[1] << 16 | K2[0] >>> 16,
              K2[3],
              K2[2] << 16 | K2[1] >>> 16
            ];
            var C3 = this._C = [
              K2[2] << 16 | K2[2] >>> 16,
              K2[0] & 4294901760 | K2[1] & 65535,
              K2[3] << 16 | K2[3] >>> 16,
              K2[1] & 4294901760 | K2[2] & 65535,
              K2[0] << 16 | K2[0] >>> 16,
              K2[2] & 4294901760 | K2[3] & 65535,
              K2[1] << 16 | K2[1] >>> 16,
              K2[3] & 4294901760 | K2[0] & 65535
            ];
            this._b = 0;
            for (var i2 = 0; i2 < 4; i2++) {
              nextState.call(this);
            }
            for (var i2 = 0; i2 < 8; i2++) {
              C3[i2] ^= X2[i2 + 4 & 7];
            }
            if (iv2) {
              var IV = iv2.words;
              var IV_0 = IV[0];
              var IV_1 = IV[1];
              var i0 = (IV_0 << 8 | IV_0 >>> 24) & 16711935 | (IV_0 << 24 | IV_0 >>> 8) & 4278255360;
              var i22 = (IV_1 << 8 | IV_1 >>> 24) & 16711935 | (IV_1 << 24 | IV_1 >>> 8) & 4278255360;
              var i1 = i0 >>> 16 | i22 & 4294901760;
              var i3 = i22 << 16 | i0 & 65535;
              C3[0] ^= i0;
              C3[1] ^= i1;
              C3[2] ^= i22;
              C3[3] ^= i3;
              C3[4] ^= i0;
              C3[5] ^= i1;
              C3[6] ^= i22;
              C3[7] ^= i3;
              for (var i2 = 0; i2 < 4; i2++) {
                nextState.call(this);
              }
            }
          },
          _doProcessBlock: function(M2, offset) {
            var X2 = this._X;
            nextState.call(this);
            S2[0] = X2[0] ^ X2[5] >>> 16 ^ X2[3] << 16;
            S2[1] = X2[2] ^ X2[7] >>> 16 ^ X2[5] << 16;
            S2[2] = X2[4] ^ X2[1] >>> 16 ^ X2[7] << 16;
            S2[3] = X2[6] ^ X2[3] >>> 16 ^ X2[1] << 16;
            for (var i2 = 0; i2 < 4; i2++) {
              S2[i2] = (S2[i2] << 8 | S2[i2] >>> 24) & 16711935 | (S2[i2] << 24 | S2[i2] >>> 8) & 4278255360;
              M2[offset + i2] ^= S2[i2];
            }
          },
          blockSize: 128 / 32,
          ivSize: 64 / 32
        });
        function nextState() {
          var X2 = this._X;
          var C3 = this._C;
          for (var i2 = 0; i2 < 8; i2++) {
            C_[i2] = C3[i2];
          }
          C3[0] = C3[0] + 1295307597 + this._b | 0;
          C3[1] = C3[1] + 3545052371 + (C3[0] >>> 0 < C_[0] >>> 0 ? 1 : 0) | 0;
          C3[2] = C3[2] + 886263092 + (C3[1] >>> 0 < C_[1] >>> 0 ? 1 : 0) | 0;
          C3[3] = C3[3] + 1295307597 + (C3[2] >>> 0 < C_[2] >>> 0 ? 1 : 0) | 0;
          C3[4] = C3[4] + 3545052371 + (C3[3] >>> 0 < C_[3] >>> 0 ? 1 : 0) | 0;
          C3[5] = C3[5] + 886263092 + (C3[4] >>> 0 < C_[4] >>> 0 ? 1 : 0) | 0;
          C3[6] = C3[6] + 1295307597 + (C3[5] >>> 0 < C_[5] >>> 0 ? 1 : 0) | 0;
          C3[7] = C3[7] + 3545052371 + (C3[6] >>> 0 < C_[6] >>> 0 ? 1 : 0) | 0;
          this._b = C3[7] >>> 0 < C_[7] >>> 0 ? 1 : 0;
          for (var i2 = 0; i2 < 8; i2++) {
            var gx = X2[i2] + C3[i2];
            var ga2 = gx & 65535;
            var gb = gx >>> 16;
            var gh = ((ga2 * ga2 >>> 17) + ga2 * gb >>> 15) + gb * gb;
            var gl2 = ((gx & 4294901760) * gx | 0) + ((gx & 65535) * gx | 0);
            G2[i2] = gh ^ gl2;
          }
          X2[0] = G2[0] + (G2[7] << 16 | G2[7] >>> 16) + (G2[6] << 16 | G2[6] >>> 16) | 0;
          X2[1] = G2[1] + (G2[0] << 8 | G2[0] >>> 24) + G2[7] | 0;
          X2[2] = G2[2] + (G2[1] << 16 | G2[1] >>> 16) + (G2[0] << 16 | G2[0] >>> 16) | 0;
          X2[3] = G2[3] + (G2[2] << 8 | G2[2] >>> 24) + G2[1] | 0;
          X2[4] = G2[4] + (G2[3] << 16 | G2[3] >>> 16) + (G2[2] << 16 | G2[2] >>> 16) | 0;
          X2[5] = G2[5] + (G2[4] << 8 | G2[4] >>> 24) + G2[3] | 0;
          X2[6] = G2[6] + (G2[5] << 16 | G2[5] >>> 16) + (G2[4] << 16 | G2[4] >>> 16) | 0;
          X2[7] = G2[7] + (G2[6] << 8 | G2[6] >>> 24) + G2[5] | 0;
        }
        C2.Rabbit = StreamCipher._createHelper(Rabbit);
      })();
      (function() {
        var C2 = CryptoJS2;
        var C_lib = C2.lib;
        var StreamCipher = C_lib.StreamCipher;
        var C_algo = C2.algo;
        var S2 = [];
        var C_ = [];
        var G2 = [];
        var RabbitLegacy = C_algo.RabbitLegacy = StreamCipher.extend({
          _doReset: function() {
            var K2 = this._key.words;
            var iv2 = this.cfg.iv;
            var X2 = this._X = [
              K2[0],
              K2[3] << 16 | K2[2] >>> 16,
              K2[1],
              K2[0] << 16 | K2[3] >>> 16,
              K2[2],
              K2[1] << 16 | K2[0] >>> 16,
              K2[3],
              K2[2] << 16 | K2[1] >>> 16
            ];
            var C3 = this._C = [
              K2[2] << 16 | K2[2] >>> 16,
              K2[0] & 4294901760 | K2[1] & 65535,
              K2[3] << 16 | K2[3] >>> 16,
              K2[1] & 4294901760 | K2[2] & 65535,
              K2[0] << 16 | K2[0] >>> 16,
              K2[2] & 4294901760 | K2[3] & 65535,
              K2[1] << 16 | K2[1] >>> 16,
              K2[3] & 4294901760 | K2[0] & 65535
            ];
            this._b = 0;
            for (var i2 = 0; i2 < 4; i2++) {
              nextState.call(this);
            }
            for (var i2 = 0; i2 < 8; i2++) {
              C3[i2] ^= X2[i2 + 4 & 7];
            }
            if (iv2) {
              var IV = iv2.words;
              var IV_0 = IV[0];
              var IV_1 = IV[1];
              var i0 = (IV_0 << 8 | IV_0 >>> 24) & 16711935 | (IV_0 << 24 | IV_0 >>> 8) & 4278255360;
              var i22 = (IV_1 << 8 | IV_1 >>> 24) & 16711935 | (IV_1 << 24 | IV_1 >>> 8) & 4278255360;
              var i1 = i0 >>> 16 | i22 & 4294901760;
              var i3 = i22 << 16 | i0 & 65535;
              C3[0] ^= i0;
              C3[1] ^= i1;
              C3[2] ^= i22;
              C3[3] ^= i3;
              C3[4] ^= i0;
              C3[5] ^= i1;
              C3[6] ^= i22;
              C3[7] ^= i3;
              for (var i2 = 0; i2 < 4; i2++) {
                nextState.call(this);
              }
            }
          },
          _doProcessBlock: function(M2, offset) {
            var X2 = this._X;
            nextState.call(this);
            S2[0] = X2[0] ^ X2[5] >>> 16 ^ X2[3] << 16;
            S2[1] = X2[2] ^ X2[7] >>> 16 ^ X2[5] << 16;
            S2[2] = X2[4] ^ X2[1] >>> 16 ^ X2[7] << 16;
            S2[3] = X2[6] ^ X2[3] >>> 16 ^ X2[1] << 16;
            for (var i2 = 0; i2 < 4; i2++) {
              S2[i2] = (S2[i2] << 8 | S2[i2] >>> 24) & 16711935 | (S2[i2] << 24 | S2[i2] >>> 8) & 4278255360;
              M2[offset + i2] ^= S2[i2];
            }
          },
          blockSize: 128 / 32,
          ivSize: 64 / 32
        });
        function nextState() {
          var X2 = this._X;
          var C3 = this._C;
          for (var i2 = 0; i2 < 8; i2++) {
            C_[i2] = C3[i2];
          }
          C3[0] = C3[0] + 1295307597 + this._b | 0;
          C3[1] = C3[1] + 3545052371 + (C3[0] >>> 0 < C_[0] >>> 0 ? 1 : 0) | 0;
          C3[2] = C3[2] + 886263092 + (C3[1] >>> 0 < C_[1] >>> 0 ? 1 : 0) | 0;
          C3[3] = C3[3] + 1295307597 + (C3[2] >>> 0 < C_[2] >>> 0 ? 1 : 0) | 0;
          C3[4] = C3[4] + 3545052371 + (C3[3] >>> 0 < C_[3] >>> 0 ? 1 : 0) | 0;
          C3[5] = C3[5] + 886263092 + (C3[4] >>> 0 < C_[4] >>> 0 ? 1 : 0) | 0;
          C3[6] = C3[6] + 1295307597 + (C3[5] >>> 0 < C_[5] >>> 0 ? 1 : 0) | 0;
          C3[7] = C3[7] + 3545052371 + (C3[6] >>> 0 < C_[6] >>> 0 ? 1 : 0) | 0;
          this._b = C3[7] >>> 0 < C_[7] >>> 0 ? 1 : 0;
          for (var i2 = 0; i2 < 8; i2++) {
            var gx = X2[i2] + C3[i2];
            var ga2 = gx & 65535;
            var gb = gx >>> 16;
            var gh = ((ga2 * ga2 >>> 17) + ga2 * gb >>> 15) + gb * gb;
            var gl2 = ((gx & 4294901760) * gx | 0) + ((gx & 65535) * gx | 0);
            G2[i2] = gh ^ gl2;
          }
          X2[0] = G2[0] + (G2[7] << 16 | G2[7] >>> 16) + (G2[6] << 16 | G2[6] >>> 16) | 0;
          X2[1] = G2[1] + (G2[0] << 8 | G2[0] >>> 24) + G2[7] | 0;
          X2[2] = G2[2] + (G2[1] << 16 | G2[1] >>> 16) + (G2[0] << 16 | G2[0] >>> 16) | 0;
          X2[3] = G2[3] + (G2[2] << 8 | G2[2] >>> 24) + G2[1] | 0;
          X2[4] = G2[4] + (G2[3] << 16 | G2[3] >>> 16) + (G2[2] << 16 | G2[2] >>> 16) | 0;
          X2[5] = G2[5] + (G2[4] << 8 | G2[4] >>> 24) + G2[3] | 0;
          X2[6] = G2[6] + (G2[5] << 16 | G2[5] >>> 16) + (G2[4] << 16 | G2[4] >>> 16) | 0;
          X2[7] = G2[7] + (G2[6] << 8 | G2[6] >>> 24) + G2[5] | 0;
        }
        C2.RabbitLegacy = StreamCipher._createHelper(RabbitLegacy);
      })();
      return CryptoJS2;
    });
  }
});

// lib/entry.mjs
var entry_exports = {};
__export(entry_exports, {
  DRPY: () => DRPY2,
  default: () => entry_default
});
module.exports = __toCommonJS(entry_exports);

// lib/drpy2.min.js
var drpy2_min_exports = {};
__export(drpy2_min_exports, {
  default: () => drpy2_min_default
});

// vendor/cheerio.min.js
var e2;
var t = function() {
  return t = Object.assign || function(e9) {
    for (var t3, n2 = 1, r2 = arguments.length; n2 < r2; n2++) for (var i2 in t3 = arguments[n2]) Object.prototype.hasOwnProperty.call(t3, i2) && (e9[i2] = t3[i2]);
    return e9;
  }, t.apply(this, arguments);
};
var n = { xml: false, decodeEntities: true };
var r = { _useHtmlParser2: true, xmlMode: true };
function i(e9) {
  return (null == e9 ? void 0 : e9.xml) ? "boolean" == typeof e9.xml ? r : t(t({}, r), e9.xml) : null != e9 ? e9 : void 0;
}
!(function(e9) {
  e9.Root = "root", e9.Text = "text", e9.Directive = "directive", e9.Comment = "comment", e9.Script = "script", e9.Style = "style", e9.Tag = "tag", e9.CDATA = "cdata", e9.Doctype = "doctype";
})(e2 || (e2 = {}));
var s = e2.Root;
var a = e2.Text;
var o = e2.Directive;
var c = e2.Comment;
var l = e2.Script;
var h = e2.Style;
var u = e2.Tag;
var p2 = e2.CDATA;
var f = e2.Doctype;
var d2 = class {
  constructor() {
    this.parent = null, this.prev = null, this.next = null, this.startIndex = null, this.endIndex = null;
  }
  get parentNode() {
    return this.parent;
  }
  set parentNode(e9) {
    this.parent = e9;
  }
  get previousSibling() {
    return this.prev;
  }
  set previousSibling(e9) {
    this.prev = e9;
  }
  get nextSibling() {
    return this.next;
  }
  set nextSibling(e9) {
    this.next = e9;
  }
  cloneNode(e9 = false) {
    return v2(this, e9);
  }
};
var E = class extends d2 {
  constructor(e9) {
    super(), this.data = e9;
  }
  get nodeValue() {
    return this.data;
  }
  set nodeValue(e9) {
    this.data = e9;
  }
};
var m = class extends E {
  constructor() {
    super(...arguments), this.type = e2.Text;
  }
  get nodeType() {
    return 3;
  }
};
var T = class extends E {
  constructor() {
    super(...arguments), this.type = e2.Comment;
  }
  get nodeType() {
    return 8;
  }
};
var _ = class extends E {
  constructor(t3, n2) {
    super(n2), this.name = t3, this.type = e2.Directive;
  }
  get nodeType() {
    return 1;
  }
};
var A = class extends d2 {
  constructor(e9) {
    super(), this.children = e9;
  }
  get firstChild() {
    var e9;
    return null !== (e9 = this.children[0]) && void 0 !== e9 ? e9 : null;
  }
  get lastChild() {
    return this.children.length > 0 ? this.children[this.children.length - 1] : null;
  }
  get childNodes() {
    return this.children;
  }
  set childNodes(e9) {
    this.children = e9;
  }
};
var g = class extends A {
  constructor() {
    super(...arguments), this.type = e2.CDATA;
  }
  get nodeType() {
    return 4;
  }
};
var N = class extends A {
  constructor() {
    super(...arguments), this.type = e2.Root;
  }
  get nodeType() {
    return 9;
  }
};
var C = class extends A {
  constructor(t3, n2, r2 = [], i2 = "script" === t3 ? e2.Script : "style" === t3 ? e2.Style : e2.Tag) {
    super(r2), this.name = t3, this.attribs = n2, this.type = i2;
  }
  get nodeType() {
    return 1;
  }
  get tagName() {
    return this.name;
  }
  set tagName(e9) {
    this.name = e9;
  }
  get attributes() {
    return Object.keys(this.attribs).map(((e9) => {
      var t3, n2;
      return { name: e9, value: this.attribs[e9], namespace: null === (t3 = this["x-attribsNamespace"]) || void 0 === t3 ? void 0 : t3[e9], prefix: null === (n2 = this["x-attribsPrefix"]) || void 0 === n2 ? void 0 : n2[e9] };
    }));
  }
};
function I(t3) {
  return (n2 = t3).type === e2.Tag || n2.type === e2.Script || n2.type === e2.Style;
  var n2;
}
function S(t3) {
  return t3.type === e2.CDATA;
}
function b(t3) {
  return t3.type === e2.Text;
}
function O(t3) {
  return t3.type === e2.Comment;
}
function y(t3) {
  return t3.type === e2.Directive;
}
function L(t3) {
  return t3.type === e2.Root;
}
function k2(e9) {
  return Object.prototype.hasOwnProperty.call(e9, "children");
}
function v2(e9, t3 = false) {
  let n2;
  if (b(e9)) n2 = new m(e9.data);
  else if (O(e9)) n2 = new T(e9.data);
  else if (I(e9)) {
    const r2 = t3 ? D(e9.children) : [], i2 = new C(e9.name, { ...e9.attribs }, r2);
    r2.forEach(((e10) => e10.parent = i2)), null != e9.namespace && (i2.namespace = e9.namespace), e9["x-attribsNamespace"] && (i2["x-attribsNamespace"] = { ...e9["x-attribsNamespace"] }), e9["x-attribsPrefix"] && (i2["x-attribsPrefix"] = { ...e9["x-attribsPrefix"] }), n2 = i2;
  } else if (S(e9)) {
    const r2 = t3 ? D(e9.children) : [], i2 = new g(r2);
    r2.forEach(((e10) => e10.parent = i2)), n2 = i2;
  } else if (L(e9)) {
    const r2 = t3 ? D(e9.children) : [], i2 = new N(r2);
    r2.forEach(((e10) => e10.parent = i2)), e9["x-mode"] && (i2["x-mode"] = e9["x-mode"]), n2 = i2;
  } else {
    if (!y(e9)) throw new Error(`Not implemented yet: ${e9.type}`);
    {
      const t4 = new _(e9.name, e9.data);
      null != e9["x-name"] && (t4["x-name"] = e9["x-name"], t4["x-publicId"] = e9["x-publicId"], t4["x-systemId"] = e9["x-systemId"]), n2 = t4;
    }
  }
  return n2.startIndex = e9.startIndex, n2.endIndex = e9.endIndex, null != e9.sourceCodeLocation && (n2.sourceCodeLocation = e9.sourceCodeLocation), n2;
}
function D(e9) {
  const t3 = e9.map(((e10) => v2(e10, true)));
  for (let e10 = 1; e10 < t3.length; e10++) t3[e10].prev = t3[e10 - 1], t3[e10 - 1].next = t3[e10];
  return t3;
}
var R = { withStartIndices: false, withEndIndices: false, xmlMode: false };
var M = class {
  constructor(e9, t3, n2) {
    this.dom = [], this.root = new N(this.dom), this.done = false, this.tagStack = [this.root], this.lastNode = null, this.parser = null, "function" == typeof t3 && (n2 = t3, t3 = R), "object" == typeof e9 && (t3 = e9, e9 = void 0), this.callback = null != e9 ? e9 : null, this.options = null != t3 ? t3 : R, this.elementCB = null != n2 ? n2 : null;
  }
  onparserinit(e9) {
    this.parser = e9;
  }
  onreset() {
    this.dom = [], this.root = new N(this.dom), this.done = false, this.tagStack = [this.root], this.lastNode = null, this.parser = null;
  }
  onend() {
    this.done || (this.done = true, this.parser = null, this.handleCallback(null));
  }
  onerror(e9) {
    this.handleCallback(e9);
  }
  onclosetag() {
    this.lastNode = null;
    const e9 = this.tagStack.pop();
    this.options.withEndIndices && (e9.endIndex = this.parser.endIndex), this.elementCB && this.elementCB(e9);
  }
  onopentag(t3, n2) {
    const r2 = this.options.xmlMode ? e2.Tag : void 0, i2 = new C(t3, n2, void 0, r2);
    this.addNode(i2), this.tagStack.push(i2);
  }
  ontext(t3) {
    const { lastNode: n2 } = this;
    if (n2 && n2.type === e2.Text) n2.data += t3, this.options.withEndIndices && (n2.endIndex = this.parser.endIndex);
    else {
      const e9 = new m(t3);
      this.addNode(e9), this.lastNode = e9;
    }
  }
  oncomment(t3) {
    if (this.lastNode && this.lastNode.type === e2.Comment) return void (this.lastNode.data += t3);
    const n2 = new T(t3);
    this.addNode(n2), this.lastNode = n2;
  }
  oncommentend() {
    this.lastNode = null;
  }
  oncdatastart() {
    const e9 = new m(""), t3 = new g([e9]);
    this.addNode(t3), e9.parent = t3, this.lastNode = e9;
  }
  oncdataend() {
    this.lastNode = null;
  }
  onprocessinginstruction(e9, t3) {
    const n2 = new _(e9, t3);
    this.addNode(n2);
  }
  handleCallback(e9) {
    if ("function" == typeof this.callback) this.callback(e9, this.dom);
    else if (e9) throw e9;
  }
  addNode(e9) {
    const t3 = this.tagStack[this.tagStack.length - 1], n2 = t3.children[t3.children.length - 1];
    this.options.withStartIndices && (e9.startIndex = this.parser.startIndex), this.options.withEndIndices && (e9.endIndex = this.parser.endIndex), t3.children.push(e9), n2 && (e9.prev = n2, n2.next = e9), e9.parent = t3, this.lastNode = null;
  }
};
var P = /["&'<>$\x80-\uFFFF]/g;
var x = /* @__PURE__ */ new Map([[34, "&quot;"], [38, "&amp;"], [39, "&apos;"], [60, "&lt;"], [62, "&gt;"]]);
var w = null != String.prototype.codePointAt ? (e9, t3) => e9.codePointAt(t3) : (e9, t3) => 55296 == (64512 & e9.charCodeAt(t3)) ? 1024 * (e9.charCodeAt(t3) - 55296) + e9.charCodeAt(t3 + 1) - 56320 + 65536 : e9.charCodeAt(t3);
function B(e9) {
  let t3, n2 = "", r2 = 0;
  for (; null !== (t3 = P.exec(e9)); ) {
    const i2 = t3.index, s2 = e9.charCodeAt(i2), a2 = x.get(s2);
    void 0 !== a2 ? (n2 += e9.substring(r2, i2) + a2, r2 = i2 + 1) : (n2 += `${e9.substring(r2, i2)}&#x${w(e9, i2).toString(16)};`, r2 = P.lastIndex += Number(55296 == (64512 & s2)));
  }
  return n2 + e9.substr(r2);
}
function F(e9, t3) {
  return function(n2) {
    let r2, i2 = 0, s2 = "";
    for (; r2 = e9.exec(n2); ) i2 !== r2.index && (s2 += n2.substring(i2, r2.index)), s2 += t3.get(r2[0].charCodeAt(0)), i2 = r2.index + 1;
    return s2 + n2.substring(i2);
  };
}
var U = F(/["&\u00A0]/g, /* @__PURE__ */ new Map([[34, "&quot;"], [38, "&amp;"], [160, "&nbsp;"]]));
var H = F(/[&<>\u00A0]/g, /* @__PURE__ */ new Map([[38, "&amp;"], [60, "&lt;"], [62, "&gt;"], [160, "&nbsp;"]]));
var G = new Map(["altGlyph", "altGlyphDef", "altGlyphItem", "animateColor", "animateMotion", "animateTransform", "clipPath", "feBlend", "feColorMatrix", "feComponentTransfer", "feComposite", "feConvolveMatrix", "feDiffuseLighting", "feDisplacementMap", "feDistantLight", "feDropShadow", "feFlood", "feFuncA", "feFuncB", "feFuncG", "feFuncR", "feGaussianBlur", "feImage", "feMerge", "feMergeNode", "feMorphology", "feOffset", "fePointLight", "feSpecularLighting", "feSpotLight", "feTile", "feTurbulence", "foreignObject", "glyphRef", "linearGradient", "radialGradient", "textPath"].map(((e9) => [e9.toLowerCase(), e9])));
var Y = new Map(["definitionURL", "attributeName", "attributeType", "baseFrequency", "baseProfile", "calcMode", "clipPathUnits", "diffuseConstant", "edgeMode", "filterUnits", "glyphRef", "gradientTransform", "gradientUnits", "kernelMatrix", "kernelUnitLength", "keyPoints", "keySplines", "keyTimes", "lengthAdjust", "limitingConeAngle", "markerHeight", "markerUnits", "markerWidth", "maskContentUnits", "maskUnits", "numOctaves", "pathLength", "patternContentUnits", "patternTransform", "patternUnits", "pointsAtX", "pointsAtY", "pointsAtZ", "preserveAlpha", "preserveAspectRatio", "primitiveUnits", "refX", "refY", "repeatCount", "repeatDur", "requiredExtensions", "requiredFeatures", "specularConstant", "specularExponent", "spreadMethod", "startOffset", "stdDeviation", "stitchTiles", "surfaceScale", "systemLanguage", "tableValues", "targetX", "targetY", "textLength", "viewBox", "viewTarget", "xChannelSelector", "yChannelSelector", "zoomAndPan"].map(((e9) => [e9.toLowerCase(), e9])));
var q = /* @__PURE__ */ new Set(["style", "script", "xmp", "iframe", "noembed", "noframes", "plaintext", "noscript"]);
function K(e9) {
  return e9.replace(/"/g, "&quot;");
}
var j = /* @__PURE__ */ new Set(["area", "base", "basefont", "br", "col", "command", "embed", "frame", "hr", "img", "input", "isindex", "keygen", "link", "meta", "param", "source", "track", "wbr"]);
function V(e9, t3 = {}) {
  const n2 = "length" in e9 ? e9 : [e9];
  let r2 = "";
  for (let e10 = 0; e10 < n2.length; e10++) r2 += W(n2[e10], t3);
  return r2;
}
function W(e9, t3) {
  switch (e9.type) {
    case s:
      return V(e9.children, t3);
    case f:
    case o:
      return `<${e9.data}>`;
    case c:
      return (function(e10) {
        return `<!--${e10.data}-->`;
      })(e9);
    case p2:
      return (function(e10) {
        return `<![CDATA[${e10.children[0].data}]]>`;
      })(e9);
    case l:
    case h:
    case u:
      return (function(e10, t4) {
        var n2;
        "foreign" === t4.xmlMode && (e10.name = null !== (n2 = G.get(e10.name)) && void 0 !== n2 ? n2 : e10.name, e10.parent && Q.has(e10.parent.name) && (t4 = { ...t4, xmlMode: false }));
        !t4.xmlMode && X.has(e10.name) && (t4 = { ...t4, xmlMode: "foreign" });
        let r2 = `<${e10.name}`;
        const i2 = (function(e11, t5) {
          var n3;
          if (!e11) return;
          const r3 = false === (null !== (n3 = t5.encodeEntities) && void 0 !== n3 ? n3 : t5.decodeEntities) ? K : t5.xmlMode || "utf8" !== t5.encodeEntities ? B : U;
          return Object.keys(e11).map(((n4) => {
            var i3, s2;
            const a2 = null !== (i3 = e11[n4]) && void 0 !== i3 ? i3 : "";
            return "foreign" === t5.xmlMode && (n4 = null !== (s2 = Y.get(n4)) && void 0 !== s2 ? s2 : n4), t5.emptyAttrs || t5.xmlMode || "" !== a2 ? `${n4}="${r3(a2)}"` : n4;
          })).join(" ");
        })(e10.attribs, t4);
        i2 && (r2 += ` ${i2}`);
        0 === e10.children.length && (t4.xmlMode ? false !== t4.selfClosingTags : t4.selfClosingTags && j.has(e10.name)) ? (t4.xmlMode || (r2 += " "), r2 += "/>") : (r2 += ">", e10.children.length > 0 && (r2 += V(e10.children, t4)), !t4.xmlMode && j.has(e10.name) || (r2 += `</${e10.name}>`));
        return r2;
      })(e9, t3);
    case a:
      return (function(e10, t4) {
        var n2;
        let r2 = e10.data || "";
        false === (null !== (n2 = t4.encodeEntities) && void 0 !== n2 ? n2 : t4.decodeEntities) || !t4.xmlMode && e10.parent && q.has(e10.parent.name) || (r2 = t4.xmlMode || "utf8" !== t4.encodeEntities ? B(r2) : H(r2));
        return r2;
      })(e9, t3);
  }
}
var Q = /* @__PURE__ */ new Set(["mi", "mo", "mn", "ms", "mtext", "annotation-xml", "foreignObject", "desc", "title"]);
var X = /* @__PURE__ */ new Set(["svg", "math"]);
function $(e9, t3) {
  return V(e9, t3);
}
function z(e9) {
  return Array.isArray(e9) ? e9.map(z).join("") : k2(e9) && !O(e9) ? z(e9.children) : b(e9) ? e9.data : "";
}
function J(t3) {
  return Array.isArray(t3) ? t3.map(J).join("") : k2(t3) && (t3.type === e2.Tag || S(t3)) ? J(t3.children) : b(t3) ? t3.data : "";
}
function Z(e9) {
  return k2(e9) ? e9.children : [];
}
function ee(e9) {
  return e9.parent || null;
}
function te(e9) {
  const t3 = ee(e9);
  if (null != t3) return Z(t3);
  const n2 = [e9];
  let { prev: r2, next: i2 } = e9;
  for (; null != r2; ) n2.unshift(r2), { prev: r2 } = r2;
  for (; null != i2; ) n2.push(i2), { next: i2 } = i2;
  return n2;
}
function ne(e9) {
  let { next: t3 } = e9;
  for (; null !== t3 && !I(t3); ) ({ next: t3 } = t3);
  return t3;
}
function re(e9) {
  let { prev: t3 } = e9;
  for (; null !== t3 && !I(t3); ) ({ prev: t3 } = t3);
  return t3;
}
function ie(e9) {
  if (e9.prev && (e9.prev.next = e9.next), e9.next && (e9.next.prev = e9.prev), e9.parent) {
    const t3 = e9.parent.children;
    t3.splice(t3.lastIndexOf(e9), 1);
  }
}
function se(e9, t3, n2 = true, r2 = 1 / 0) {
  return Array.isArray(t3) || (t3 = [t3]), ae(e9, t3, n2, r2);
}
function ae(e9, t3, n2, r2) {
  const i2 = [];
  for (const s2 of t3) {
    if (e9(s2) && (i2.push(s2), --r2 <= 0)) break;
    if (n2 && k2(s2) && s2.children.length > 0) {
      const t4 = ae(e9, s2.children, n2, r2);
      if (i2.push(...t4), r2 -= t4.length, r2 <= 0) break;
    }
  }
  return i2;
}
function oe(e9, t3, n2 = true) {
  let r2 = null;
  for (let i2 = 0; i2 < t3.length && !r2; i2++) {
    const s2 = t3[i2];
    I(s2) && (e9(s2) ? r2 = s2 : n2 && s2.children.length > 0 && (r2 = oe(e9, s2.children, true)));
  }
  return r2;
}
var ce = { tag_name: (e9) => "function" == typeof e9 ? (t3) => I(t3) && e9(t3.name) : "*" === e9 ? I : (t3) => I(t3) && t3.name === e9, tag_type: (e9) => "function" == typeof e9 ? (t3) => e9(t3.type) : (t3) => t3.type === e9, tag_contains: (e9) => "function" == typeof e9 ? (t3) => b(t3) && e9(t3.data) : (t3) => b(t3) && t3.data === e9 };
function le(e9, t3) {
  return "function" == typeof t3 ? (n2) => I(n2) && t3(n2.attribs[e9]) : (n2) => I(n2) && n2.attribs[e9] === t3;
}
function he(e9, t3) {
  return (n2) => e9(n2) || t3(n2);
}
function ue(e9) {
  const t3 = Object.keys(e9).map(((t4) => {
    const n2 = e9[t4];
    return Object.prototype.hasOwnProperty.call(ce, t4) ? ce[t4](n2) : le(t4, n2);
  }));
  return 0 === t3.length ? null : t3.reduce(he);
}
function pe(e9, t3, n2 = true, r2 = 1 / 0) {
  return se(ce.tag_name(e9), t3, n2, r2);
}
var fe;
function de(e9, t3) {
  const n2 = [], r2 = [];
  if (e9 === t3) return 0;
  let i2 = k2(e9) ? e9 : e9.parent;
  for (; i2; ) n2.unshift(i2), i2 = i2.parent;
  for (i2 = k2(t3) ? t3 : t3.parent; i2; ) r2.unshift(i2), i2 = i2.parent;
  const s2 = Math.min(n2.length, r2.length);
  let a2 = 0;
  for (; a2 < s2 && n2[a2] === r2[a2]; ) a2++;
  if (0 === a2) return fe.DISCONNECTED;
  const o2 = n2[a2 - 1], c2 = o2.children, l2 = n2[a2], h2 = r2[a2];
  return c2.indexOf(l2) > c2.indexOf(h2) ? o2 === t3 ? fe.FOLLOWING | fe.CONTAINED_BY : fe.FOLLOWING : o2 === e9 ? fe.PRECEDING | fe.CONTAINS : fe.PRECEDING;
}
function Ee(e9) {
  return (e9 = e9.filter(((e10, t3, n2) => !n2.includes(e10, t3 + 1)))).sort(((e10, t3) => {
    const n2 = de(e10, t3);
    return n2 & fe.PRECEDING ? -1 : n2 & fe.FOLLOWING ? 1 : 0;
  })), e9;
}
!(function(e9) {
  e9[e9.DISCONNECTED = 1] = "DISCONNECTED", e9[e9.PRECEDING = 2] = "PRECEDING", e9[e9.FOLLOWING = 4] = "FOLLOWING", e9[e9.CONTAINS = 8] = "CONTAINS", e9[e9.CONTAINED_BY = 16] = "CONTAINED_BY";
})(fe || (fe = {}));
var me = ["url", "type", "lang"];
var Te = ["fileSize", "bitrate", "framerate", "samplingrate", "channels", "duration", "height", "width"];
function _e(e9) {
  return pe("media:content", e9).map(((e10) => {
    const { attribs: t3 } = e10, n2 = { medium: t3.medium, isDefault: !!t3.isDefault };
    for (const e11 of me) t3[e11] && (n2[e11] = t3[e11]);
    for (const e11 of Te) t3[e11] && (n2[e11] = parseInt(t3[e11], 10));
    return t3.expression && (n2.expression = t3.expression), n2;
  }));
}
function Ae(e9, t3) {
  return pe(e9, t3, true, 1)[0];
}
function ge(e9, t3, n2 = false) {
  return z(pe(e9, t3, n2, 1)).trim();
}
function Ne(e9, t3, n2, r2, i2 = false) {
  const s2 = ge(n2, r2, i2);
  s2 && (e9[t3] = s2);
}
function Ce(e9) {
  return "rss" === e9 || "feed" === e9 || "rdf:RDF" === e9;
}
var Ie;
var Se = Object.freeze({ __proto__: null, isTag: I, isCDATA: S, isText: b, isComment: O, isDocument: L, hasChildren: k2, getOuterHTML: $, getInnerHTML: function(e9, t3) {
  return k2(e9) ? e9.children.map(((e10) => $(e10, t3))).join("") : "";
}, getText: function e3(t3) {
  return Array.isArray(t3) ? t3.map(e3).join("") : I(t3) ? "br" === t3.name ? "\n" : e3(t3.children) : S(t3) ? e3(t3.children) : b(t3) ? t3.data : "";
}, textContent: z, innerText: J, getChildren: Z, getParent: ee, getSiblings: te, getAttributeValue: function(e9, t3) {
  var n2;
  return null === (n2 = e9.attribs) || void 0 === n2 ? void 0 : n2[t3];
}, hasAttrib: function(e9, t3) {
  return null != e9.attribs && Object.prototype.hasOwnProperty.call(e9.attribs, t3) && null != e9.attribs[t3];
}, getName: function(e9) {
  return e9.name;
}, nextElementSibling: ne, prevElementSibling: re, removeElement: ie, replaceElement: function(e9, t3) {
  const n2 = t3.prev = e9.prev;
  n2 && (n2.next = t3);
  const r2 = t3.next = e9.next;
  r2 && (r2.prev = t3);
  const i2 = t3.parent = e9.parent;
  if (i2) {
    const n3 = i2.children;
    n3[n3.lastIndexOf(e9)] = t3, e9.parent = null;
  }
}, appendChild: function(e9, t3) {
  if (ie(t3), t3.next = null, t3.parent = e9, e9.children.push(t3) > 1) {
    const n2 = e9.children[e9.children.length - 2];
    n2.next = t3, t3.prev = n2;
  } else t3.prev = null;
}, append: function(e9, t3) {
  ie(t3);
  const { parent: n2 } = e9, r2 = e9.next;
  if (t3.next = r2, t3.prev = e9, e9.next = t3, t3.parent = n2, r2) {
    if (r2.prev = t3, n2) {
      const e10 = n2.children;
      e10.splice(e10.lastIndexOf(r2), 0, t3);
    }
  } else n2 && n2.children.push(t3);
}, prependChild: function(e9, t3) {
  if (ie(t3), t3.parent = e9, t3.prev = null, 1 !== e9.children.unshift(t3)) {
    const n2 = e9.children[1];
    n2.prev = t3, t3.next = n2;
  } else t3.next = null;
}, prepend: function(e9, t3) {
  ie(t3);
  const { parent: n2 } = e9;
  if (n2) {
    const r2 = n2.children;
    r2.splice(r2.indexOf(e9), 0, t3);
  }
  e9.prev && (e9.prev.next = t3), t3.parent = n2, t3.prev = e9.prev, t3.next = e9, e9.prev = t3;
}, filter: se, find: ae, findOneChild: function(e9, t3) {
  return t3.find(e9);
}, findOne: oe, existsOne: function e4(t3, n2) {
  return n2.some(((n3) => I(n3) && (t3(n3) || n3.children.length > 0 && e4(t3, n3.children))));
}, findAll: function(e9, t3) {
  var n2;
  const r2 = [], i2 = t3.filter(I);
  let s2;
  for (; s2 = i2.shift(); ) {
    const t4 = null === (n2 = s2.children) || void 0 === n2 ? void 0 : n2.filter(I);
    t4 && t4.length > 0 && i2.unshift(...t4), e9(s2) && r2.push(s2);
  }
  return r2;
}, testElement: function(e9, t3) {
  const n2 = ue(e9);
  return !n2 || n2(t3);
}, getElements: function(e9, t3, n2, r2 = 1 / 0) {
  const i2 = ue(e9);
  return i2 ? se(i2, t3, n2, r2) : [];
}, getElementById: function(e9, t3, n2 = true) {
  return Array.isArray(t3) || (t3 = [t3]), oe(le("id", e9), t3, n2);
}, getElementsByTagName: pe, getElementsByTagType: function(e9, t3, n2 = true, r2 = 1 / 0) {
  return se(ce.tag_type(e9), t3, n2, r2);
}, removeSubsets: function(e9) {
  let t3 = e9.length;
  for (; --t3 >= 0; ) {
    const n2 = e9[t3];
    if (t3 > 0 && e9.lastIndexOf(n2, t3 - 1) >= 0) e9.splice(t3, 1);
    else for (let r2 = n2.parent; r2; r2 = r2.parent) if (e9.includes(r2)) {
      e9.splice(t3, 1);
      break;
    }
  }
  return e9;
}, get DocumentPosition() {
  return fe;
}, compareDocumentPosition: de, uniqueSort: Ee, getFeed: function(e9) {
  const t3 = Ae(Ce, e9);
  return t3 ? "feed" === t3.name ? (function(e10) {
    var t4;
    const n2 = e10.children, r2 = { type: "atom", items: pe("entry", n2).map(((e11) => {
      var t5;
      const { children: n3 } = e11, r3 = { media: _e(n3) };
      Ne(r3, "id", "id", n3), Ne(r3, "title", "title", n3);
      const i3 = null === (t5 = Ae("link", n3)) || void 0 === t5 ? void 0 : t5.attribs.href;
      i3 && (r3.link = i3);
      const s3 = ge("summary", n3) || ge("content", n3);
      s3 && (r3.description = s3);
      const a2 = ge("updated", n3);
      return a2 && (r3.pubDate = new Date(a2)), r3;
    })) };
    Ne(r2, "id", "id", n2), Ne(r2, "title", "title", n2);
    const i2 = null === (t4 = Ae("link", n2)) || void 0 === t4 ? void 0 : t4.attribs.href;
    i2 && (r2.link = i2);
    Ne(r2, "description", "subtitle", n2);
    const s2 = ge("updated", n2);
    s2 && (r2.updated = new Date(s2));
    return Ne(r2, "author", "email", n2, true), r2;
  })(t3) : (function(e10) {
    var t4, n2;
    const r2 = null !== (n2 = null === (t4 = Ae("channel", e10.children)) || void 0 === t4 ? void 0 : t4.children) && void 0 !== n2 ? n2 : [], i2 = { type: e10.name.substr(0, 3), id: "", items: pe("item", e10.children).map(((e11) => {
      const { children: t5 } = e11, n3 = { media: _e(t5) };
      Ne(n3, "id", "guid", t5), Ne(n3, "title", "title", t5), Ne(n3, "link", "link", t5), Ne(n3, "description", "description", t5);
      const r3 = ge("pubDate", t5);
      return r3 && (n3.pubDate = new Date(r3)), n3;
    })) };
    Ne(i2, "title", "title", r2), Ne(i2, "link", "link", r2), Ne(i2, "description", "description", r2);
    const s2 = ge("lastBuildDate", r2);
    s2 && (i2.updated = new Date(s2));
    return Ne(i2, "author", "managingEditor", r2, true), i2;
  })(t3) : null;
} });
var be = "undefined" != typeof global ? global : "undefined" != typeof self ? self : "undefined" != typeof window ? window : {};
function Oe(e9) {
  if (Object.keys) return Object.keys(e9);
  var t3 = [];
  for (var n2 in e9) t3.push(n2);
  return t3;
}
function ye(e9, t3) {
  if (e9.forEach) return e9.forEach(t3);
  for (var n2 = 0; n2 < e9.length; n2++) t3(e9[n2], n2, e9);
}
function Le() {
  try {
    return Object.defineProperty({}, "_", {}), function(e9, t3, n2) {
      Object.defineProperty(e9, t3, { writable: true, enumerable: false, configurable: true, value: n2 });
    };
  } catch (e9) {
    return function(e10, t3, n2) {
      e10[t3] = n2;
    };
  }
}
var ke = ["Array", "Boolean", "Date", "Error", "EvalError", "Function", "Infinity", "JSON", "Math", "NaN", "Number", "Object", "RangeError", "ReferenceError", "RegExp", "String", "SyntaxError", "TypeError", "URIError", "decodeURI", "decodeURIComponent", "encodeURI", "encodeURIComponent", "escape", "eval", "isFinite", "isNaN", "parseFloat", "parseInt", "undefined", "unescape"];
function ve() {
}
function De(e9) {
  if (!(this instanceof De)) return new De(e9);
  this.code = e9;
}
function Re(e9) {
  if (Me(e9)) return e9;
  var t3 = new ve();
  return "object" == typeof e9 && ye(Oe(e9), (function(n2) {
    t3[n2] = e9[n2];
  })), t3;
}
function Me(e9) {
  return e9 instanceof ve;
}
ve.prototype = {}, De.prototype.runInContext = function(e9) {
  if (!(e9 instanceof ve)) throw new TypeError("needs a 'context' argument.");
  if (be.document) {
    var t3 = be.document.createElement("iframe");
    t3.style || (t3.style = {}), t3.style.display = "none", be.document.body.appendChild(t3);
    var n2 = t3.contentWindow, r2 = n2.eval, i2 = n2.execScript;
    !r2 && i2 && (i2.call(n2, "null"), r2 = n2.eval), ye(Oe(e9), (function(t4) {
      n2[t4] = e9[t4];
    })), ye(ke, (function(t4) {
      e9[t4] && (n2[t4] = e9[t4]);
    }));
    var s2 = Oe(n2), a2 = r2.call(n2, this.code);
    return ye(Oe(n2), (function(t4) {
      (t4 in e9 || -1 === (function(e10, t5) {
        if (xe) return e10.indexOf(t5);
        for (var n3 = 0; n3 < e10.length; ++n3) if (e10[n3] === t5) return n3;
        return -1;
      })(s2, t4)) && (e9[t4] = n2[t4]);
    })), ye(ke, (function(t4) {
      var r3, i3, s3;
      t4 in e9 || (r3 = e9, i3 = t4, s3 = n2[t4], "function" != typeof Ie && (Ie = Le), Ie(r3, i3, s3));
    })), be.document.body.removeChild(t3), a2;
  }
  return (function(e10, t4) {
    var n3 = Oe(be);
    return n3.push("with (this.__ctx__){return eval(this.__code__)}"), Function.apply(null, n3).apply({ __code__: e10, __ctx__: t4 });
  })(this.code, e9);
}, De.prototype.runInThisContext = function() {
  return new Function("code", "return eval(code);").call(be, this.code);
}, De.prototype.runInNewContext = function(e9) {
  var t3 = Re(e9), n2 = this.runInContext(t3);
  return e9 && ye(Oe(t3), (function(n3) {
    e9[n3] = t3[n3];
  })), n2;
};
var Pe = { runInContext: function(e9, t3, n2) {
  return new De(e9).runInContext(t3, n2);
}, isContext: Me, createContext: Re, createScript: function(e9) {
  return new De(e9);
}, Script: De, runInThisContext: function(e9, t3) {
  return new De(e9).runInThisContext(t3);
}, runInNewContext: function(e9, t3, n2) {
  return new De(e9).runInNewContext(t3, n2);
} };
var xe = [].indexOf;
var { hasOwnProperty: we } = Object.prototype;
function Be(e9, t3) {
  return (e9 = e9.slice()).push(t3), e9;
}
function Fe(e9, t3) {
  return (t3 = t3.slice()).unshift(e9), t3;
}
var Ue = class extends Error {
  constructor(e9) {
    super('JSONPath should not be called with "new" (it prevents return of (unwrapped) scalar values)'), this.avoidNew = true, this.value = e9, this.name = "NewError";
  }
};
function He(e9, t3, n2, r2, i2) {
  if (!(this instanceof He)) try {
    return new He(e9, t3, n2, r2, i2);
  } catch (e10) {
    if (!e10.avoidNew) throw e10;
    return e10.value;
  }
  "string" == typeof e9 && (i2 = r2, r2 = n2, n2 = t3, t3 = e9, e9 = null);
  const s2 = e9 && "object" == typeof e9;
  if (e9 = e9 || {}, this.json = e9.json || n2, this.path = e9.path || t3, this.resultType = e9.resultType || "value", this.flatten = e9.flatten || false, this.wrap = !we.call(e9, "wrap") || e9.wrap, this.sandbox = e9.sandbox || {}, this.preventEval = e9.preventEval || false, this.parent = e9.parent || null, this.parentProperty = e9.parentProperty || null, this.callback = e9.callback || r2 || null, this.otherTypeCallback = e9.otherTypeCallback || i2 || function() {
    throw new TypeError("You must supply an otherTypeCallback callback option with the @other() operator.");
  }, false !== e9.autostart) {
    const r3 = { path: s2 ? e9.path : t3 };
    s2 ? "json" in e9 && (r3.json = e9.json) : r3.json = n2;
    const i3 = this.evaluate(r3);
    if (!i3 || "object" != typeof i3) throw new Ue(i3);
    return i3;
  }
}
He.prototype.evaluate = function(e9, t3, n2, r2) {
  let i2 = this.parent, s2 = this.parentProperty, { flatten: a2, wrap: o2 } = this;
  if (this.currResultType = this.resultType, this.currPreventEval = this.preventEval, this.currSandbox = this.sandbox, n2 = n2 || this.callback, this.currOtherTypeCallback = r2 || this.otherTypeCallback, t3 = t3 || this.json, (e9 = e9 || this.path) && "object" == typeof e9 && !Array.isArray(e9)) {
    if (!e9.path && "" !== e9.path) throw new TypeError('You must supply a "path" property when providing an object argument to JSONPath.evaluate().');
    if (!we.call(e9, "json")) throw new TypeError('You must supply a "json" property when providing an object argument to JSONPath.evaluate().');
    ({ json: t3 } = e9), a2 = we.call(e9, "flatten") ? e9.flatten : a2, this.currResultType = we.call(e9, "resultType") ? e9.resultType : this.currResultType, this.currSandbox = we.call(e9, "sandbox") ? e9.sandbox : this.currSandbox, o2 = we.call(e9, "wrap") ? e9.wrap : o2, this.currPreventEval = we.call(e9, "preventEval") ? e9.preventEval : this.currPreventEval, n2 = we.call(e9, "callback") ? e9.callback : n2, this.currOtherTypeCallback = we.call(e9, "otherTypeCallback") ? e9.otherTypeCallback : this.currOtherTypeCallback, i2 = we.call(e9, "parent") ? e9.parent : i2, s2 = we.call(e9, "parentProperty") ? e9.parentProperty : s2, e9 = e9.path;
  }
  if (i2 = i2 || null, s2 = s2 || null, Array.isArray(e9) && (e9 = He.toPathString(e9)), !e9 && "" !== e9 || !t3) return;
  const c2 = He.toPathArray(e9);
  "$" === c2[0] && c2.length > 1 && c2.shift(), this._hasParentSelector = null;
  const l2 = this._trace(c2, t3, ["$"], i2, s2, n2).filter((function(e10) {
    return e10 && !e10.isParentSelector;
  }));
  return l2.length ? o2 || 1 !== l2.length || l2[0].hasArrExpr ? l2.reduce(((e10, t4) => {
    const n3 = this._getPreferredOutput(t4);
    return a2 && Array.isArray(n3) ? e10 = e10.concat(n3) : e10.push(n3), e10;
  }), []) : this._getPreferredOutput(l2[0]) : o2 ? [] : void 0;
}, He.prototype._getPreferredOutput = function(e9) {
  const t3 = this.currResultType;
  switch (t3) {
    case "all": {
      const t4 = Array.isArray(e9.path) ? e9.path : He.toPathArray(e9.path);
      return e9.pointer = He.toPointer(t4), e9.path = "string" == typeof e9.path ? e9.path : He.toPathString(e9.path), e9;
    }
    case "value":
    case "parent":
    case "parentProperty":
      return e9[t3];
    case "path":
      return He.toPathString(e9[t3]);
    case "pointer":
      return He.toPointer(e9.path);
    default:
      throw new TypeError("Unknown result type");
  }
}, He.prototype._handleCallback = function(e9, t3, n2) {
  if (t3) {
    const r2 = this._getPreferredOutput(e9);
    e9.path = "string" == typeof e9.path ? e9.path : He.toPathString(e9.path), t3(r2, n2, e9);
  }
}, He.prototype._trace = function(e9, t3, n2, r2, i2, s2, a2, o2) {
  let c2;
  if (!e9.length) return c2 = { path: n2, value: t3, parent: r2, parentProperty: i2, hasArrExpr: a2 }, this._handleCallback(c2, s2, "value"), c2;
  const l2 = e9[0], h2 = e9.slice(1), u2 = [];
  function p3(e10) {
    Array.isArray(e10) ? e10.forEach(((e11) => {
      u2.push(e11);
    })) : u2.push(e10);
  }
  if (("string" != typeof l2 || o2) && t3 && we.call(t3, l2)) p3(this._trace(h2, t3[l2], Be(n2, l2), t3, l2, s2, a2));
  else if ("*" === l2) this._walk(t3, ((e10) => {
    p3(this._trace(h2, t3[e10], Be(n2, e10), t3, e10, s2, true, true));
  }));
  else if (".." === l2) p3(this._trace(h2, t3, n2, r2, i2, s2, a2)), this._walk(t3, ((r3) => {
    "object" == typeof t3[r3] && p3(this._trace(e9.slice(), t3[r3], Be(n2, r3), t3, r3, s2, true));
  }));
  else {
    if ("^" === l2) return this._hasParentSelector = true, { path: n2.slice(0, -1), expr: h2, isParentSelector: true };
    if ("~" === l2) return c2 = { path: Be(n2, l2), value: i2, parent: r2, parentProperty: null }, this._handleCallback(c2, s2, "property"), c2;
    if ("$" === l2) p3(this._trace(h2, t3, n2, null, null, s2, a2));
    else if (/^(-?\d*):(-?\d*):?(\d*)$/u.test(l2)) p3(this._slice(l2, h2, t3, n2, r2, i2, s2));
    else if (0 === l2.indexOf("?(")) {
      if (this.currPreventEval) throw new Error("Eval [?(expr)] prevented in JSONPath expression.");
      const e10 = l2.replace(/^\?\((.*?)\)$/u, "$1");
      this._walk(t3, ((a3) => {
        this._eval(e10, t3[a3], a3, n2, r2, i2) && p3(this._trace(h2, t3[a3], Be(n2, a3), t3, a3, s2, true));
      }));
    } else if ("(" === l2[0]) {
      if (this.currPreventEval) throw new Error("Eval [(expr)] prevented in JSONPath expression.");
      p3(this._trace(Fe(this._eval(l2, t3, n2[n2.length - 1], n2.slice(0, -1), r2, i2), h2), t3, n2, r2, i2, s2, a2));
    } else if ("@" === l2[0]) {
      let e10 = false;
      const a3 = l2.slice(1, -2);
      switch (a3) {
        case "scalar":
          t3 && ["object", "function"].includes(typeof t3) || (e10 = true);
          break;
        case "boolean":
        case "string":
        case "undefined":
        case "function":
          typeof t3 === a3 && (e10 = true);
          break;
        case "integer":
          !Number.isFinite(t3) || t3 % 1 || (e10 = true);
          break;
        case "number":
          Number.isFinite(t3) && (e10 = true);
          break;
        case "nonFinite":
          "number" != typeof t3 || Number.isFinite(t3) || (e10 = true);
          break;
        case "object":
          t3 && typeof t3 === a3 && (e10 = true);
          break;
        case "array":
          Array.isArray(t3) && (e10 = true);
          break;
        case "other":
          e10 = this.currOtherTypeCallback(t3, n2, r2, i2);
          break;
        case "null":
          null === t3 && (e10 = true);
          break;
        default:
          throw new TypeError("Unknown value type " + a3);
      }
      if (e10) return c2 = { path: n2, value: t3, parent: r2, parentProperty: i2 }, this._handleCallback(c2, s2, "value"), c2;
    } else if ("`" === l2[0] && t3 && we.call(t3, l2.slice(1))) {
      const e10 = l2.slice(1);
      p3(this._trace(h2, t3[e10], Be(n2, e10), t3, e10, s2, a2, true));
    } else if (l2.includes(",")) {
      const e10 = l2.split(",");
      for (const a3 of e10) p3(this._trace(Fe(a3, h2), t3, n2, r2, i2, s2, true));
    } else !o2 && t3 && we.call(t3, l2) && p3(this._trace(h2, t3[l2], Be(n2, l2), t3, l2, s2, a2, true));
  }
  if (this._hasParentSelector) for (let e10 = 0; e10 < u2.length; e10++) {
    const n3 = u2[e10];
    if (n3 && n3.isParentSelector) {
      const o3 = this._trace(n3.expr, t3, n3.path, r2, i2, s2, a2);
      if (Array.isArray(o3)) {
        u2[e10] = o3[0];
        const t4 = o3.length;
        for (let n4 = 1; n4 < t4; n4++) e10++, u2.splice(e10, 0, o3[n4]);
      } else u2[e10] = o3;
    }
  }
  return u2;
}, He.prototype._walk = function(e9, t3) {
  if (Array.isArray(e9)) {
    const n2 = e9.length;
    for (let e10 = 0; e10 < n2; e10++) t3(e10);
  } else e9 && "object" == typeof e9 && Object.keys(e9).forEach(((e10) => {
    t3(e10);
  }));
}, He.prototype._slice = function(e9, t3, n2, r2, i2, s2, a2) {
  if (!Array.isArray(n2)) return;
  const o2 = n2.length, c2 = e9.split(":"), l2 = c2[2] && Number.parseInt(c2[2]) || 1;
  let h2 = c2[0] && Number.parseInt(c2[0]) || 0, u2 = c2[1] && Number.parseInt(c2[1]) || o2;
  h2 = h2 < 0 ? Math.max(0, h2 + o2) : Math.min(o2, h2), u2 = u2 < 0 ? Math.max(0, u2 + o2) : Math.min(o2, u2);
  const p3 = [];
  for (let e10 = h2; e10 < u2; e10 += l2) {
    this._trace(Fe(e10, t3), n2, r2, i2, s2, a2, true).forEach(((e11) => {
      p3.push(e11);
    }));
  }
  return p3;
}, He.prototype._eval = function(e9, t3, n2, r2, i2, s2) {
  this.currSandbox._$_parentProperty = s2, this.currSandbox._$_parent = i2, this.currSandbox._$_property = n2, this.currSandbox._$_root = this.json, this.currSandbox._$_v = t3;
  const a2 = e9.includes("@path");
  a2 && (this.currSandbox._$_path = He.toPathString(r2.concat([n2])));
  const o2 = "script:" + e9;
  if (!He.cache[o2]) {
    let t4 = e9.replace(/@parentProperty/gu, "_$_parentProperty").replace(/@parent/gu, "_$_parent").replace(/@property/gu, "_$_property").replace(/@root/gu, "_$_root").replace(/@([.\s)[])/gu, "_$_v$1");
    a2 && (t4 = t4.replace(/@path/gu, "_$_path")), He.cache[o2] = new this.vm.Script(t4);
  }
  try {
    return He.cache[o2].runInNewContext(this.currSandbox);
  } catch (t4) {
    throw new Error("jsonPath: " + t4.message + ": " + e9);
  }
}, He.cache = {}, He.toPathString = function(e9) {
  const t3 = e9, n2 = t3.length;
  let r2 = "$";
  for (let e10 = 1; e10 < n2; e10++) /^(~|\^|@.*?\(\))$/u.test(t3[e10]) || (r2 += /^[0-9*]+$/u.test(t3[e10]) ? "[" + t3[e10] + "]" : "['" + t3[e10] + "']");
  return r2;
}, He.toPointer = function(e9) {
  const t3 = e9, n2 = t3.length;
  let r2 = "";
  for (let e10 = 1; e10 < n2; e10++) /^(~|\^|@.*?\(\))$/u.test(t3[e10]) || (r2 += "/" + t3[e10].toString().replace(/~/gu, "~0").replace(/\//gu, "~1"));
  return r2;
}, He.toPathArray = function(e9) {
  const { cache: t3 } = He;
  if (t3[e9]) return t3[e9].concat();
  const n2 = [], r2 = e9.replace(/@(?:null|boolean|number|string|integer|undefined|nonFinite|scalar|array|object|function|other)\(\)/gu, ";$&;").replace(/[['](\??\(.*?\))[\]']/gu, (function(e10, t4) {
    return "[#" + (n2.push(t4) - 1) + "]";
  })).replace(/\[['"]([^'\]]*)['"]\]/gu, (function(e10, t4) {
    return "['" + t4.replace(/\./gu, "%@%").replace(/~/gu, "%%@@%%") + "']";
  })).replace(/~/gu, ";~;").replace(/['"]?\.['"]?(?![^[]*\])|\[['"]?/gu, ";").replace(/%@%/gu, ".").replace(/%%@@%%/gu, "~").replace(/(?:;)?(\^+)(?:;)?/gu, (function(e10, t4) {
    return ";" + t4.split("").join(";") + ";";
  })).replace(/;;;|;;/gu, ";..;").replace(/;$|'?\]|'$/gu, ""), i2 = r2.split(";").map((function(e10) {
    const t4 = e10.match(/#(\d+)/u);
    return t4 && t4[1] ? n2[t4[1]] : e10;
  }));
  return t3[e9] = i2, t3[e9].concat();
}, He.prototype.vm = Pe;
var Ge = "undefined" != typeof globalThis ? globalThis : "undefined" != typeof window ? window : "undefined" != typeof global ? global : "undefined" != typeof self ? self : {};
function Ye() {
  throw new Error("Dynamic requires are not currently supported by rollup-plugin-commonjs");
}
function qe(e9) {
  return e9 && e9.__esModule && Object.prototype.hasOwnProperty.call(e9, "default") ? e9.default : e9;
}
function Ke(e9, t3) {
  return e9(t3 = { exports: {} }, t3.exports), t3.exports;
}
var je = Ke((function(e9) {
  var t3 = Array.prototype, n2 = Object.prototype, r2 = { "&": "&amp;", '"': "&quot;", "'": "&#39;", "<": "&lt;", ">": "&gt;" }, i2 = /[&"'<>]/g, s2 = e9.exports = {};
  function a2(e10, t4) {
    return n2.hasOwnProperty.call(e10, t4);
  }
  function o2(e10) {
    return r2[e10];
  }
  function c2(e10, t4, n3) {
    var r3, i3, s3;
    if (e10 instanceof Error && (e10 = (i3 = e10).name + ": " + i3.message), Object.setPrototypeOf ? (r3 = new Error(e10), Object.setPrototypeOf(r3, c2.prototype)) : (r3 = this, Object.defineProperty(r3, "message", { enumerable: false, writable: true, value: e10 })), Object.defineProperty(r3, "name", { value: "Template render error" }), Error.captureStackTrace && Error.captureStackTrace(r3, this.constructor), i3) {
      var a3 = Object.getOwnPropertyDescriptor(i3, "stack");
      (s3 = a3 && (a3.get || function() {
        return a3.value;
      })) || (s3 = function() {
        return i3.stack;
      });
    } else {
      var o3 = new Error(e10).stack;
      s3 = function() {
        return o3;
      };
    }
    return Object.defineProperty(r3, "stack", { get: function() {
      return s3.call(r3);
    } }), Object.defineProperty(r3, "cause", { value: i3 }), r3.lineno = t4, r3.colno = n3, r3.firstUpdate = true, r3.Update = function(e11) {
      var t5 = "(" + (e11 || "unknown path") + ")";
      return this.firstUpdate && (this.lineno && this.colno ? t5 += " [Line " + this.lineno + ", Column " + this.colno + "]" : this.lineno && (t5 += " [Line " + this.lineno + "]")), t5 += "\n ", this.firstUpdate && (t5 += " "), this.message = t5 + (this.message || ""), this.firstUpdate = false, this;
    }, r3;
  }
  function l2(e10) {
    return "[object Function]" === n2.toString.call(e10);
  }
  function h2(e10) {
    return "[object Array]" === n2.toString.call(e10);
  }
  function u2(e10) {
    return "[object String]" === n2.toString.call(e10);
  }
  function p3(e10) {
    return "[object Object]" === n2.toString.call(e10);
  }
  function f2(e10) {
    var t4 = (function(e11) {
      return e11 ? "string" == typeof e11 ? e11.split(".") : [e11] : [];
    })(e10);
    return function(e11) {
      for (var n3 = e11, r3 = 0; r3 < t4.length; r3++) {
        var i3 = t4[r3];
        if (!a2(n3, i3)) return;
        n3 = n3[i3];
      }
      return n3;
    };
  }
  function d3(e10) {
    return Array.prototype.slice.call(e10);
  }
  function E2(e10, t4, n3) {
    return Array.prototype.indexOf.call(e10 || [], t4, n3);
  }
  function m2(e10) {
    var t4 = [];
    for (var n3 in e10) a2(e10, n3) && t4.push(n3);
    return t4;
  }
  s2.hasOwnProp = a2, s2._prettifyError = function(e10, t4, n3) {
    if (n3.Update || (n3 = new s2.TemplateError(n3)), n3.Update(e10), !t4) {
      var r3 = n3;
      (n3 = new Error(r3.message)).name = r3.name;
    }
    return n3;
  }, Object.setPrototypeOf ? Object.setPrototypeOf(c2.prototype, Error.prototype) : c2.prototype = Object.create(Error.prototype, { constructor: { value: c2 } }), s2.TemplateError = c2, s2.escape = function(e10) {
    return e10.replace(i2, o2);
  }, s2.isFunction = l2, s2.isArray = h2, s2.isString = u2, s2.isObject = p3, s2.getAttrGetter = f2, s2.groupBy = function(e10, t4, n3) {
    for (var r3 = {}, i3 = l2(t4) ? t4 : f2(t4), s3 = 0; s3 < e10.length; s3++) {
      var a3 = e10[s3], o3 = i3(a3, s3);
      if (void 0 === o3 && true === n3) throw new TypeError('groupby: attribute "' + t4 + '" resolved to undefined');
      (r3[o3] || (r3[o3] = [])).push(a3);
    }
    return r3;
  }, s2.toArray = d3, s2.without = function(e10) {
    var t4 = [];
    if (!e10) return t4;
    for (var n3 = e10.length, r3 = d3(arguments).slice(1), i3 = -1; ++i3 < n3; ) -1 === E2(r3, e10[i3]) && t4.push(e10[i3]);
    return t4;
  }, s2.repeat = function(e10, t4) {
    for (var n3 = "", r3 = 0; r3 < t4; r3++) n3 += e10;
    return n3;
  }, s2.each = function(e10, n3, r3) {
    if (null != e10) {
      if (t3.forEach && e10.forEach === t3.forEach) e10.forEach(n3, r3);
      else if (e10.length === +e10.length) for (var i3 = 0, s3 = e10.length; i3 < s3; i3++) n3.call(r3, e10[i3], i3, e10);
    }
  }, s2.map = function(e10, n3) {
    var r3 = [];
    if (null == e10) return r3;
    if (t3.map && e10.map === t3.map) return e10.map(n3);
    for (var i3 = 0; i3 < e10.length; i3++) r3[r3.length] = n3(e10[i3], i3);
    return e10.length === +e10.length && (r3.length = e10.length), r3;
  }, s2.asyncIter = function(e10, t4, n3) {
    var r3 = -1;
    !(function i3() {
      ++r3 < e10.length ? t4(e10[r3], r3, i3, n3) : n3();
    })();
  }, s2.asyncFor = function(e10, t4, n3) {
    var r3 = m2(e10 || {}), i3 = r3.length, s3 = -1;
    !(function a3() {
      s3++;
      var o3 = r3[s3];
      s3 < i3 ? t4(o3, e10[o3], s3, i3, a3) : n3();
    })();
  }, s2.indexOf = E2, s2.keys = m2, s2._entries = function(e10) {
    return m2(e10).map((function(t4) {
      return [t4, e10[t4]];
    }));
  }, s2._values = function(e10) {
    return m2(e10).map((function(t4) {
      return e10[t4];
    }));
  }, s2._assign = s2.extend = function(e10, t4) {
    return e10 = e10 || {}, m2(t4).forEach((function(n3) {
      e10[n3] = t4[n3];
    })), e10;
  }, s2.inOperator = function(e10, t4) {
    if (h2(t4) || u2(t4)) return -1 !== t4.indexOf(e10);
    if (p3(t4)) return e10 in t4;
    throw new Error('Cannot use "in" operator to search for "' + e10 + '" in unexpected types.');
  };
}));
function Ve() {
  throw new Error("setTimeout has not been defined");
}
function We() {
  throw new Error("clearTimeout has not been defined");
}
var Qe = Ve;
var Xe = We;
function $e(e9) {
  if (Qe === setTimeout) return setTimeout(e9, 0);
  if ((Qe === Ve || !Qe) && setTimeout) return Qe = setTimeout, setTimeout(e9, 0);
  try {
    return Qe(e9, 0);
  } catch (t3) {
    try {
      return Qe.call(null, e9, 0);
    } catch (t4) {
      return Qe.call(this, e9, 0);
    }
  }
}
"function" == typeof be.setTimeout && (Qe = setTimeout), "function" == typeof be.clearTimeout && (Xe = clearTimeout);
var ze;
var Je = [];
var Ze = false;
var et = -1;
function tt() {
  Ze && ze && (Ze = false, ze.length ? Je = ze.concat(Je) : et = -1, Je.length && nt());
}
function nt() {
  if (!Ze) {
    var e9 = $e(tt);
    Ze = true;
    for (var t3 = Je.length; t3; ) {
      for (ze = Je, Je = []; ++et < t3; ) ze && ze[et].run();
      et = -1, t3 = Je.length;
    }
    ze = null, Ze = false, (function(e10) {
      if (Xe === clearTimeout) return clearTimeout(e10);
      if ((Xe === We || !Xe) && clearTimeout) return Xe = clearTimeout, clearTimeout(e10);
      try {
        Xe(e10);
      } catch (t4) {
        try {
          return Xe.call(null, e10);
        } catch (t5) {
          return Xe.call(this, e10);
        }
      }
    })(e9);
  }
}
function rt(e9, t3) {
  this.fun = e9, this.array = t3;
}
rt.prototype.run = function() {
  this.fun.apply(null, this.array);
};
function it2() {
}
var st = it2;
var at = it2;
var ot = it2;
var ct = it2;
var lt = it2;
var ht = it2;
var ut = it2;
var pt = be.performance || {};
var ft = pt.now || pt.mozNow || pt.msNow || pt.oNow || pt.webkitNow || function() {
  return (/* @__PURE__ */ new Date()).getTime();
};
var dt = /* @__PURE__ */ new Date();
var Et = { nextTick: function(e9) {
  var t3 = new Array(arguments.length - 1);
  if (arguments.length > 1) for (var n2 = 1; n2 < arguments.length; n2++) t3[n2 - 1] = arguments[n2];
  Je.push(new rt(e9, t3)), 1 !== Je.length || Ze || $e(nt);
}, title: "browser", browser: true, env: {}, argv: [], version: "", versions: {}, on: st, addListener: at, once: ot, off: ct, removeListener: lt, removeAllListeners: ht, emit: ut, binding: function(e9) {
  throw new Error("process.binding is not supported");
}, cwd: function() {
  return "/";
}, chdir: function(e9) {
  throw new Error("process.chdir is not supported");
}, umask: function() {
  return 0;
}, hrtime: function(e9) {
  var t3 = 1e-3 * ft.call(pt), n2 = Math.floor(t3), r2 = Math.floor(t3 % 1 * 1e9);
  return e9 && (n2 -= e9[0], (r2 -= e9[1]) < 0 && (n2--, r2 += 1e9)), [n2, r2];
}, platform: "browser", release: {}, config: {}, uptime: function() {
  return (/* @__PURE__ */ new Date() - dt) / 1e3;
} };
function mt() {
}
function Tt() {
  Tt.init.call(this);
}
function _t(e9) {
  return void 0 === e9._maxListeners ? Tt.defaultMaxListeners : e9._maxListeners;
}
function At(e9, t3, n2) {
  if (t3) e9.call(n2);
  else for (var r2 = e9.length, i2 = yt(e9, r2), s2 = 0; s2 < r2; ++s2) i2[s2].call(n2);
}
function gt(e9, t3, n2, r2) {
  if (t3) e9.call(n2, r2);
  else for (var i2 = e9.length, s2 = yt(e9, i2), a2 = 0; a2 < i2; ++a2) s2[a2].call(n2, r2);
}
function Nt(e9, t3, n2, r2, i2) {
  if (t3) e9.call(n2, r2, i2);
  else for (var s2 = e9.length, a2 = yt(e9, s2), o2 = 0; o2 < s2; ++o2) a2[o2].call(n2, r2, i2);
}
function Ct(e9, t3, n2, r2, i2, s2) {
  if (t3) e9.call(n2, r2, i2, s2);
  else for (var a2 = e9.length, o2 = yt(e9, a2), c2 = 0; c2 < a2; ++c2) o2[c2].call(n2, r2, i2, s2);
}
function It(e9, t3, n2, r2) {
  if (t3) e9.apply(n2, r2);
  else for (var i2 = e9.length, s2 = yt(e9, i2), a2 = 0; a2 < i2; ++a2) s2[a2].apply(n2, r2);
}
function St(e9, t3, n2, r2) {
  var i2, s2, a2;
  if ("function" != typeof n2) throw new TypeError('"listener" argument must be a function');
  if ((s2 = e9._events) ? (s2.newListener && (e9.emit("newListener", t3, n2.listener ? n2.listener : n2), s2 = e9._events), a2 = s2[t3]) : (s2 = e9._events = new mt(), e9._eventsCount = 0), a2) {
    if ("function" == typeof a2 ? a2 = s2[t3] = r2 ? [n2, a2] : [a2, n2] : r2 ? a2.unshift(n2) : a2.push(n2), !a2.warned && (i2 = _t(e9)) && i2 > 0 && a2.length > i2) {
      a2.warned = true;
      var o2 = new Error("Possible EventEmitter memory leak detected. " + a2.length + " " + t3 + " listeners added. Use emitter.setMaxListeners() to increase limit");
      o2.name = "MaxListenersExceededWarning", o2.emitter = e9, o2.type = t3, o2.count = a2.length, (function(e10) {
        "function" == typeof console.warn ? console.warn(e10) : console.log(e10);
      })(o2);
    }
  } else a2 = s2[t3] = n2, ++e9._eventsCount;
  return e9;
}
function bt(e9, t3, n2) {
  var r2 = false;
  function i2() {
    e9.removeListener(t3, i2), r2 || (r2 = true, n2.apply(e9, arguments));
  }
  return i2.listener = n2, i2;
}
function Ot(e9) {
  var t3 = this._events;
  if (t3) {
    var n2 = t3[e9];
    if ("function" == typeof n2) return 1;
    if (n2) return n2.length;
  }
  return 0;
}
function yt(e9, t3) {
  for (var n2 = new Array(t3); t3--; ) n2[t3] = e9[t3];
  return n2;
}
function Lt() {
  var e9;
  Tt.call(this), this.__emitError = (e9 = this, function(t3) {
    e9.emit("error", t3);
  });
}
function kt() {
  return new Lt();
}
mt.prototype = /* @__PURE__ */ Object.create(null), Tt.EventEmitter = Tt, Tt.usingDomains = false, Tt.prototype.domain = void 0, Tt.prototype._events = void 0, Tt.prototype._maxListeners = void 0, Tt.defaultMaxListeners = 10, Tt.init = function() {
  this.domain = null, Tt.usingDomains && (void 0).active, this._events && this._events !== Object.getPrototypeOf(this)._events || (this._events = new mt(), this._eventsCount = 0), this._maxListeners = this._maxListeners || void 0;
}, Tt.prototype.setMaxListeners = function(e9) {
  if ("number" != typeof e9 || e9 < 0 || isNaN(e9)) throw new TypeError('"n" argument must be a positive number');
  return this._maxListeners = e9, this;
}, Tt.prototype.getMaxListeners = function() {
  return _t(this);
}, Tt.prototype.emit = function(e9) {
  var t3, n2, r2, i2, s2, a2, o2, c2 = "error" === e9;
  if (a2 = this._events) c2 = c2 && null == a2.error;
  else if (!c2) return false;
  if (o2 = this.domain, c2) {
    if (t3 = arguments[1], !o2) {
      if (t3 instanceof Error) throw t3;
      var l2 = new Error('Uncaught, unspecified "error" event. (' + t3 + ")");
      throw l2.context = t3, l2;
    }
    return t3 || (t3 = new Error('Uncaught, unspecified "error" event')), t3.domainEmitter = this, t3.domain = o2, t3.domainThrown = false, o2.emit("error", t3), false;
  }
  if (!(n2 = a2[e9])) return false;
  var h2 = "function" == typeof n2;
  switch (r2 = arguments.length) {
    case 1:
      At(n2, h2, this);
      break;
    case 2:
      gt(n2, h2, this, arguments[1]);
      break;
    case 3:
      Nt(n2, h2, this, arguments[1], arguments[2]);
      break;
    case 4:
      Ct(n2, h2, this, arguments[1], arguments[2], arguments[3]);
      break;
    default:
      for (i2 = new Array(r2 - 1), s2 = 1; s2 < r2; s2++) i2[s2 - 1] = arguments[s2];
      It(n2, h2, this, i2);
  }
  return true;
}, Tt.prototype.addListener = function(e9, t3) {
  return St(this, e9, t3, false);
}, Tt.prototype.on = Tt.prototype.addListener, Tt.prototype.prependListener = function(e9, t3) {
  return St(this, e9, t3, true);
}, Tt.prototype.once = function(e9, t3) {
  if ("function" != typeof t3) throw new TypeError('"listener" argument must be a function');
  return this.on(e9, bt(this, e9, t3)), this;
}, Tt.prototype.prependOnceListener = function(e9, t3) {
  if ("function" != typeof t3) throw new TypeError('"listener" argument must be a function');
  return this.prependListener(e9, bt(this, e9, t3)), this;
}, Tt.prototype.removeListener = function(e9, t3) {
  var n2, r2, i2, s2, a2;
  if ("function" != typeof t3) throw new TypeError('"listener" argument must be a function');
  if (!(r2 = this._events)) return this;
  if (!(n2 = r2[e9])) return this;
  if (n2 === t3 || n2.listener && n2.listener === t3) 0 == --this._eventsCount ? this._events = new mt() : (delete r2[e9], r2.removeListener && this.emit("removeListener", e9, n2.listener || t3));
  else if ("function" != typeof n2) {
    for (i2 = -1, s2 = n2.length; s2-- > 0; ) if (n2[s2] === t3 || n2[s2].listener && n2[s2].listener === t3) {
      a2 = n2[s2].listener, i2 = s2;
      break;
    }
    if (i2 < 0) return this;
    if (1 === n2.length) {
      if (n2[0] = void 0, 0 == --this._eventsCount) return this._events = new mt(), this;
      delete r2[e9];
    } else !(function(e10, t4) {
      for (var n3 = t4, r3 = n3 + 1, i3 = e10.length; r3 < i3; n3 += 1, r3 += 1) e10[n3] = e10[r3];
      e10.pop();
    })(n2, i2);
    r2.removeListener && this.emit("removeListener", e9, a2 || t3);
  }
  return this;
}, Tt.prototype.removeAllListeners = function(e9) {
  var t3, n2;
  if (!(n2 = this._events)) return this;
  if (!n2.removeListener) return 0 === arguments.length ? (this._events = new mt(), this._eventsCount = 0) : n2[e9] && (0 == --this._eventsCount ? this._events = new mt() : delete n2[e9]), this;
  if (0 === arguments.length) {
    for (var r2, i2 = Object.keys(n2), s2 = 0; s2 < i2.length; ++s2) "removeListener" !== (r2 = i2[s2]) && this.removeAllListeners(r2);
    return this.removeAllListeners("removeListener"), this._events = new mt(), this._eventsCount = 0, this;
  }
  if ("function" == typeof (t3 = n2[e9])) this.removeListener(e9, t3);
  else if (t3) do {
    this.removeListener(e9, t3[t3.length - 1]);
  } while (t3[0]);
  return this;
}, Tt.prototype.listeners = function(e9) {
  var t3, n2 = this._events;
  return n2 && (t3 = n2[e9]) ? "function" == typeof t3 ? [t3.listener || t3] : (function(e10) {
    for (var t4 = new Array(e10.length), n3 = 0; n3 < t4.length; ++n3) t4[n3] = e10[n3].listener || e10[n3];
    return t4;
  })(t3) : [];
}, Tt.listenerCount = function(e9, t3) {
  return "function" == typeof e9.listenerCount ? e9.listenerCount(t3) : Ot.call(e9, t3);
}, Tt.prototype.listenerCount = Ot, Tt.prototype.eventNames = function() {
  return this._eventsCount > 0 ? Reflect.ownKeys(this._events) : [];
}, ("function" == typeof Object.create ? function(e9, t3) {
  e9.super_ = t3, e9.prototype = Object.create(t3.prototype, { constructor: { value: e9, enumerable: false, writable: true, configurable: true } });
} : function(e9, t3) {
  e9.super_ = t3;
  var n2 = function() {
  };
  n2.prototype = t3.prototype, e9.prototype = new n2(), e9.prototype.constructor = e9;
})(Lt, Tt), Lt.prototype.add = function(e9) {
  e9.on("error", this.__emitError);
}, Lt.prototype.remove = function(e9) {
  e9.removeListener("error", this.__emitError);
}, Lt.prototype.bind = function(e9) {
  var t3 = this.__emitError;
  return function() {
    var n2 = Array.prototype.slice.call(arguments);
    try {
      e9.apply(null, n2);
    } catch (e10) {
      t3(e10);
    }
  };
}, Lt.prototype.intercept = function(e9) {
  var t3 = this.__emitError;
  return function(n2) {
    if (n2) t3(n2);
    else {
      var r2 = Array.prototype.slice.call(arguments, 1);
      try {
        e9.apply(null, r2);
      } catch (n3) {
        t3(n3);
      }
    }
  };
}, Lt.prototype.run = function(e9) {
  var t3 = this.__emitError;
  try {
    e9();
  } catch (e10) {
    t3(e10);
  }
  return this;
}, Lt.prototype.dispose = function() {
  return this.removeAllListeners(), this;
}, Lt.prototype.enter = Lt.prototype.exit = function() {
  return this;
};
var vt;
var Dt = { Domain: Lt, createDomain: kt, create: kt };
var Rt = "function" == typeof setImmediate;
var Mt = Pt;
function Pt(e9) {
  xt.length || (Ut(), wt = true), xt[xt.length] = e9;
}
var xt = [];
var wt = false;
var Bt = 0;
function Ft() {
  for (; Bt < xt.length; ) {
    var e9 = Bt;
    if (Bt += 1, xt[e9].call(), Bt > 1024) {
      for (var t3 = 0, n2 = xt.length - Bt; t3 < n2; t3++) xt[t3] = xt[t3 + Bt];
      xt.length -= Bt, Bt = 0;
    }
  }
  xt.length = 0, Bt = 0, wt = false;
}
function Ut() {
  var e9 = Et.domain;
  e9 && (vt || (vt = Dt), vt.active = Et.domain = null), wt && Rt ? setImmediate(Ft) : Et.nextTick(Ft), e9 && (vt.active = Et.domain = e9);
}
Pt.requestFlush = Ut;
var Ht = [];
var Gt = function(e9) {
  var t3;
  t3 = Ht.length ? Ht.pop() : new Yt();
  t3.task = e9, t3.domain = Et.domain, Mt(t3);
};
function Yt() {
  this.task = null, this.domain = null;
}
Yt.prototype.call = function() {
  this.domain && this.domain.enter();
  var e9 = true;
  try {
    this.task.call(), e9 = false, this.domain && this.domain.exit();
  } finally {
    e9 && Mt.requestFlush(), this.task = null, this.domain = null, Ht.push(this);
  }
};
var qt = Ke((function(e9) {
  !(function(t3) {
    var n2 = function() {
      var e10 = Array.prototype.slice.call(arguments);
      "function" == typeof e10[0] && e10[0].apply(null, e10.splice(1));
    }, r2 = function(e10) {
      "function" == typeof setImmediate ? setImmediate(e10) : void 0 !== Et && Et.nextTick ? Et.nextTick(e10) : setTimeout(e10, 0);
    }, i2 = Array.isArray || function(e10) {
      return "[object Array]" === Object.prototype.toString.call(e10);
    }, s2 = function(e10, t4, s3) {
      var a2 = s3 ? r2 : n2;
      if (t4 = t4 || function() {
      }, !i2(e10)) {
        var o2 = new Error("First argument to waterfall must be an array of functions");
        return t4(o2);
      }
      if (!e10.length) return t4();
      var c2 = function(e11) {
        return function(n3) {
          if (n3) t4.apply(null, arguments), t4 = function() {
          };
          else {
            var r3 = Array.prototype.slice.call(arguments, 1), i3 = e11.next();
            i3 ? r3.push(c2(i3)) : r3.push(t4), a2((function() {
              e11.apply(null, r3);
            }));
          }
        };
      };
      c2((function(e11) {
        var t5 = function(n3) {
          var r3 = function() {
            return e11.length && e11[n3].apply(null, arguments), r3.next();
          };
          return r3.next = function() {
            return n3 < e11.length - 1 ? t5(n3 + 1) : null;
          }, r3;
        };
        return t5(0);
      })(e10))();
    };
    e9.exports ? e9.exports = s2 : t3.waterfall = s2;
  })(Ge);
}));
function Kt(e9, t3, n2, r2) {
  return { type: e9, value: t3, lineno: n2, colno: r2 };
}
var jt = (function() {
  function e9(e10, t4) {
    this.str = e10, this.index = 0, this.len = e10.length, this.lineno = 0, this.colno = 0, this.in_code = false;
    var n2 = (t4 = t4 || {}).tags || {};
    this.tags = { BLOCK_START: n2.blockStart || "{%", BLOCK_END: n2.blockEnd || "%}", VARIABLE_START: n2.variableStart || "{{", VARIABLE_END: n2.variableEnd || "}}", COMMENT_START: n2.commentStart || "{#", COMMENT_END: n2.commentEnd || "#}" }, this.trimBlocks = !!t4.trimBlocks, this.lstripBlocks = !!t4.lstripBlocks;
  }
  var t3 = e9.prototype;
  return t3.nextToken = function() {
    var e10, t4 = this.lineno, n2 = this.colno;
    if (this.in_code) {
      var r2 = this.current();
      if (this.isFinished()) return null;
      if ('"' === r2 || "'" === r2) return Kt("string", this._parseString(r2), t4, n2);
      if (e10 = this._extract(" \n	\r\xA0")) return Kt("whitespace", e10, t4, n2);
      if ((e10 = this._extractString(this.tags.BLOCK_END)) || (e10 = this._extractString("-" + this.tags.BLOCK_END))) return this.in_code = false, this.trimBlocks && ("\n" === (r2 = this.current()) ? this.forward() : "\r" === r2 && (this.forward(), "\n" === (r2 = this.current()) ? this.forward() : this.back())), Kt("block-end", e10, t4, n2);
      if ((e10 = this._extractString(this.tags.VARIABLE_END)) || (e10 = this._extractString("-" + this.tags.VARIABLE_END))) return this.in_code = false, Kt("variable-end", e10, t4, n2);
      if ("r" === r2 && "/" === this.str.charAt(this.index + 1)) {
        this.forwardN(2);
        for (var i2 = ""; !this.isFinished(); ) {
          if ("/" === this.current() && "\\" !== this.previous()) {
            this.forward();
            break;
          }
          i2 += this.current(), this.forward();
        }
        for (var s2 = ["g", "i", "m", "y"], a2 = ""; !this.isFinished(); ) {
          if (!(-1 !== s2.indexOf(this.current()))) break;
          a2 += this.current(), this.forward();
        }
        return Kt("regex", { body: i2, flags: a2 }, t4, n2);
      }
      if (-1 !== "()[]{}%*-+~/#,:|.<>=!".indexOf(r2)) {
        this.forward();
        var o2, c2 = ["==", "===", "!=", "!==", "<=", ">=", "//", "**"], l2 = r2 + this.current();
        switch (-1 !== je.indexOf(c2, l2) && (this.forward(), r2 = l2, -1 !== je.indexOf(c2, l2 + this.current()) && (r2 = l2 + this.current(), this.forward())), r2) {
          case "(":
            o2 = "left-paren";
            break;
          case ")":
            o2 = "right-paren";
            break;
          case "[":
            o2 = "left-bracket";
            break;
          case "]":
            o2 = "right-bracket";
            break;
          case "{":
            o2 = "left-curly";
            break;
          case "}":
            o2 = "right-curly";
            break;
          case ",":
            o2 = "comma";
            break;
          case ":":
            o2 = "colon";
            break;
          case "~":
            o2 = "tilde";
            break;
          case "|":
            o2 = "pipe";
            break;
          default:
            o2 = "operator";
        }
        return Kt(o2, r2, t4, n2);
      }
      if ((e10 = this._extractUntil(" \n	\r\xA0()[]{}%*-+~/#,:|.<>=!")).match(/^[-+]?[0-9]+$/)) return "." === this.current() ? (this.forward(), Kt("float", e10 + "." + this._extract("0123456789"), t4, n2)) : Kt("int", e10, t4, n2);
      if (e10.match(/^(true|false)$/)) return Kt("boolean", e10, t4, n2);
      if ("none" === e10) return Kt("none", e10, t4, n2);
      if ("null" === e10) return Kt("none", e10, t4, n2);
      if (e10) return Kt("symbol", e10, t4, n2);
      throw new Error("Unexpected value while parsing: " + e10);
    }
    var h2, u2 = this.tags.BLOCK_START.charAt(0) + this.tags.VARIABLE_START.charAt(0) + this.tags.COMMENT_START.charAt(0) + this.tags.COMMENT_END.charAt(0);
    if (this.isFinished()) return null;
    if ((e10 = this._extractString(this.tags.BLOCK_START + "-")) || (e10 = this._extractString(this.tags.BLOCK_START))) return this.in_code = true, Kt("block-start", e10, t4, n2);
    if ((e10 = this._extractString(this.tags.VARIABLE_START + "-")) || (e10 = this._extractString(this.tags.VARIABLE_START))) return this.in_code = true, Kt("variable-start", e10, t4, n2);
    e10 = "";
    var p3 = false;
    for (this._matches(this.tags.COMMENT_START) && (p3 = true, e10 = this._extractString(this.tags.COMMENT_START)); null !== (h2 = this._extractUntil(u2)); ) {
      if (e10 += h2, (this._matches(this.tags.BLOCK_START) || this._matches(this.tags.VARIABLE_START) || this._matches(this.tags.COMMENT_START)) && !p3) {
        if (this.lstripBlocks && this._matches(this.tags.BLOCK_START) && this.colno > 0 && this.colno <= e10.length) {
          var f2 = e10.slice(-this.colno);
          if (/^\s+$/.test(f2) && !(e10 = e10.slice(0, -this.colno)).length) return this.nextToken();
        }
        break;
      }
      if (this._matches(this.tags.COMMENT_END)) {
        if (!p3) throw new Error("unexpected end of comment");
        e10 += this._extractString(this.tags.COMMENT_END);
        break;
      }
      e10 += this.current(), this.forward();
    }
    if (null === h2 && p3) throw new Error("expected end of comment, got end of file");
    return Kt(p3 ? "comment" : "data", e10, t4, n2);
  }, t3._parseString = function(e10) {
    this.forward();
    for (var t4 = ""; !this.isFinished() && this.current() !== e10; ) {
      var n2 = this.current();
      if ("\\" === n2) {
        switch (this.forward(), this.current()) {
          case "n":
            t4 += "\n";
            break;
          case "t":
            t4 += "	";
            break;
          case "r":
            t4 += "\r";
            break;
          default:
            t4 += this.current();
        }
        this.forward();
      } else t4 += n2, this.forward();
    }
    return this.forward(), t4;
  }, t3._matches = function(e10) {
    return this.index + e10.length > this.len ? null : this.str.slice(this.index, this.index + e10.length) === e10;
  }, t3._extractString = function(e10) {
    return this._matches(e10) ? (this.forwardN(e10.length), e10) : null;
  }, t3._extractUntil = function(e10) {
    return this._extractMatching(true, e10 || "");
  }, t3._extract = function(e10) {
    return this._extractMatching(false, e10);
  }, t3._extractMatching = function(e10, t4) {
    if (this.isFinished()) return null;
    var n2 = t4.indexOf(this.current());
    if (e10 && -1 === n2 || !e10 && -1 !== n2) {
      var r2 = this.current();
      this.forward();
      for (var i2 = t4.indexOf(this.current()); (e10 && -1 === i2 || !e10 && -1 !== i2) && !this.isFinished(); ) r2 += this.current(), this.forward(), i2 = t4.indexOf(this.current());
      return r2;
    }
    return "";
  }, t3._extractRegex = function(e10) {
    var t4 = this.currentStr().match(e10);
    return t4 ? (this.forwardN(t4[0].length), t4) : null;
  }, t3.isFinished = function() {
    return this.index >= this.len;
  }, t3.forwardN = function(e10) {
    for (var t4 = 0; t4 < e10; t4++) this.forward();
  }, t3.forward = function() {
    this.index++, "\n" === this.previous() ? (this.lineno++, this.colno = 0) : this.colno++;
  }, t3.backN = function(e10) {
    for (var t4 = 0; t4 < e10; t4++) this.back();
  }, t3.back = function() {
    if (this.index--, "\n" === this.current()) {
      this.lineno--;
      var e10 = this.src.lastIndexOf("\n", this.index - 1);
      this.colno = -1 === e10 ? this.index : this.index - e10;
    } else this.colno--;
  }, t3.current = function() {
    return this.isFinished() ? "" : this.str.charAt(this.index);
  }, t3.currentStr = function() {
    return this.isFinished() ? "" : this.str.substr(this.index);
  }, t3.previous = function() {
    return this.str.charAt(this.index - 1);
  }, e9;
})();
var Vt = { lex: function(e9, t3) {
  return new jt(e9, t3);
}, TOKEN_STRING: "string", TOKEN_WHITESPACE: "whitespace", TOKEN_DATA: "data", TOKEN_BLOCK_START: "block-start", TOKEN_BLOCK_END: "block-end", TOKEN_VARIABLE_START: "variable-start", TOKEN_VARIABLE_END: "variable-end", TOKEN_COMMENT: "comment", TOKEN_LEFT_PAREN: "left-paren", TOKEN_RIGHT_PAREN: "right-paren", TOKEN_LEFT_BRACKET: "left-bracket", TOKEN_RIGHT_BRACKET: "right-bracket", TOKEN_LEFT_CURLY: "left-curly", TOKEN_RIGHT_CURLY: "right-curly", TOKEN_OPERATOR: "operator", TOKEN_COMMA: "comma", TOKEN_COLON: "colon", TOKEN_TILDE: "tilde", TOKEN_PIPE: "pipe", TOKEN_INT: "int", TOKEN_FLOAT: "float", TOKEN_BOOLEAN: "boolean", TOKEN_NONE: "none", TOKEN_SYMBOL: "symbol", TOKEN_SPECIAL: "special", TOKEN_REGEX: "regex" };
function Wt(e9, t3) {
  for (var n2 = 0; n2 < t3.length; n2++) {
    var r2 = t3[n2];
    r2.enumerable = r2.enumerable || false, r2.configurable = true, "value" in r2 && (r2.writable = true), Object.defineProperty(e9, r2.key, r2);
  }
}
function Qt(e9, t3, n2) {
  return t3 && Wt(e9.prototype, t3), n2 && Wt(e9, n2), e9;
}
function Xt(e9, t3) {
  e9.prototype = Object.create(t3.prototype), e9.prototype.constructor = e9, $t(e9, t3);
}
function $t(e9, t3) {
  return $t = Object.setPrototypeOf || function(e10, t4) {
    return e10.__proto__ = t4, e10;
  }, $t(e9, t3);
}
function zt(e9, t3, n2) {
  n2 = n2 || {}, je.keys(n2).forEach((function(t4) {
    n2[t4] = /* @__PURE__ */ (function(e10, t5) {
      return "function" != typeof e10 || "function" != typeof t5 ? t5 : function() {
        var n3 = this.parent;
        this.parent = e10;
        var r3 = t5.apply(this, arguments);
        return this.parent = n3, r3;
      };
    })(e9.prototype[t4], n2[t4]);
  }));
  var r2 = (function(e10) {
    function n3() {
      return e10.apply(this, arguments) || this;
    }
    return Xt(n3, e10), Qt(n3, [{ key: "typename", get: function() {
      return t3;
    } }]), n3;
  })(e9);
  return je._assign(r2.prototype, n2), r2;
}
var Jt = (function() {
  function e9() {
    this.init.apply(this, arguments);
  }
  return e9.prototype.init = function() {
  }, e9.extend = function(e10, t3) {
    return "object" == typeof e10 && (t3 = e10, e10 = "anonymous"), zt(this, e10, t3);
  }, Qt(e9, [{ key: "typename", get: function() {
    return this.constructor.name;
  } }]), e9;
})();
var Zt = (function(e9) {
  function t3() {
    var t4, n2;
    return (t4 = n2 = e9.call(this) || this).init.apply(t4, arguments), n2;
  }
  return Xt(t3, e9), t3.prototype.init = function() {
  }, t3.extend = function(e10, t4) {
    return "object" == typeof e10 && (t4 = e10, e10 = "anonymous"), zt(this, e10, t4);
  }, Qt(t3, [{ key: "typename", get: function() {
    return this.constructor.name;
  } }]), t3;
})(Tt);
var en = { Obj: Jt, EmitterObj: Zt };
function tn(e9, t3) {
  for (var n2 = 0; n2 < t3.length; n2++) {
    var r2 = t3[n2];
    r2.enumerable = r2.enumerable || false, r2.configurable = true, "value" in r2 && (r2.writable = true), Object.defineProperty(e9, r2.key, r2);
  }
}
function nn(e9, t3, n2) {
  return t3 && tn(e9.prototype, t3), n2 && tn(e9, n2), e9;
}
function rn(e9, t3) {
  e9.prototype = Object.create(t3.prototype), e9.prototype.constructor = e9, sn(e9, t3);
}
function sn(e9, t3) {
  return sn = Object.setPrototypeOf || function(e10, t4) {
    return e10.__proto__ = t4, e10;
  }, sn(e9, t3);
}
function an(e9, t3, n2) {
  e9 instanceof t3 && n2.push(e9), e9 instanceof on && e9.findAll(t3, n2);
}
var on = (function(e9) {
  function t3() {
    return e9.apply(this, arguments) || this;
  }
  rn(t3, e9);
  var n2 = t3.prototype;
  return n2.init = function(e10, t4) {
    for (var n3 = arguments, r2 = this, i2 = arguments.length, s2 = new Array(i2 > 2 ? i2 - 2 : 0), a2 = 2; a2 < i2; a2++) s2[a2 - 2] = arguments[a2];
    this.lineno = e10, this.colno = t4, this.fields.forEach((function(e11, t5) {
      var i3 = n3[t5 + 2];
      void 0 === i3 && (i3 = null), r2[e11] = i3;
    }));
  }, n2.findAll = function(e10, t4) {
    var n3 = this;
    return t4 = t4 || [], this instanceof ln ? this.children.forEach((function(n4) {
      return an(n4, e10, t4);
    })) : this.fields.forEach((function(r2) {
      return an(n3[r2], e10, t4);
    })), t4;
  }, n2.iterFields = function(e10) {
    var t4 = this;
    this.fields.forEach((function(n3) {
      e10(t4[n3], n3);
    }));
  }, t3;
})(en.Obj);
var cn = (function(e9) {
  function t3() {
    return e9.apply(this, arguments) || this;
  }
  return rn(t3, e9), nn(t3, [{ key: "typename", get: function() {
    return "Value";
  } }, { key: "fields", get: function() {
    return ["value"];
  } }]), t3;
})(on);
var ln = (function(e9) {
  function t3() {
    return e9.apply(this, arguments) || this;
  }
  rn(t3, e9);
  var n2 = t3.prototype;
  return n2.init = function(t4, n3, r2) {
    e9.prototype.init.call(this, t4, n3, r2 || []);
  }, n2.addChild = function(e10) {
    this.children.push(e10);
  }, nn(t3, [{ key: "typename", get: function() {
    return "NodeList";
  } }, { key: "fields", get: function() {
    return ["children"];
  } }]), t3;
})(on);
var hn = ln.extend("Root");
var un = cn.extend("Literal");
var pn = cn.extend("Symbol");
var fn = ln.extend("Group");
var dn = ln.extend("Array");
var En = on.extend("Pair", { fields: ["key", "value"] });
var mn = ln.extend("Dict");
var Tn = on.extend("LookupVal", { fields: ["target", "val"] });
var _n = on.extend("If", { fields: ["cond", "body", "else_"] });
var An = _n.extend("IfAsync");
var gn = on.extend("InlineIf", { fields: ["cond", "body", "else_"] });
var Nn = on.extend("For", { fields: ["arr", "name", "body", "else_"] });
var Cn = Nn.extend("AsyncEach");
var In = Nn.extend("AsyncAll");
var Sn = on.extend("Macro", { fields: ["name", "args", "body"] });
var bn = Sn.extend("Caller");
var On = on.extend("Import", { fields: ["template", "target", "withContext"] });
var yn = (function(e9) {
  function t3() {
    return e9.apply(this, arguments) || this;
  }
  return rn(t3, e9), t3.prototype.init = function(t4, n2, r2, i2, s2) {
    e9.prototype.init.call(this, t4, n2, r2, i2 || new ln(), s2);
  }, nn(t3, [{ key: "typename", get: function() {
    return "FromImport";
  } }, { key: "fields", get: function() {
    return ["template", "names", "withContext"];
  } }]), t3;
})(on);
var Ln = on.extend("FunCall", { fields: ["name", "args"] });
var kn = Ln.extend("Filter");
var vn = kn.extend("FilterAsync", { fields: ["name", "args", "symbol"] });
var Dn = mn.extend("KeywordArgs");
var Rn = on.extend("Block", { fields: ["name", "body"] });
var Mn = on.extend("Super", { fields: ["blockName", "symbol"] });
var Pn = on.extend("TemplateRef", { fields: ["template"] }).extend("Extends");
var xn = on.extend("Include", { fields: ["template", "ignoreMissing"] });
var wn = on.extend("Set", { fields: ["targets", "value"] });
var Bn = on.extend("Switch", { fields: ["expr", "cases", "default"] });
var Fn = on.extend("Case", { fields: ["cond", "body"] });
var Un = ln.extend("Output");
var Hn = on.extend("Capture", { fields: ["body"] });
var Gn = un.extend("TemplateData");
var Yn = on.extend("UnaryOp", { fields: ["target"] });
var qn = on.extend("BinOp", { fields: ["left", "right"] });
var Kn = qn.extend("In");
var jn = qn.extend("Is");
var Vn = qn.extend("Or");
var Wn = qn.extend("And");
var Qn = Yn.extend("Not");
var Xn = qn.extend("Add");
var $n = qn.extend("Concat");
var zn = qn.extend("Sub");
var Jn = qn.extend("Mul");
var Zn = qn.extend("Div");
var er = qn.extend("FloorDiv");
var tr = qn.extend("Mod");
var nr = qn.extend("Pow");
var rr = Yn.extend("Neg");
var ir = Yn.extend("Pos");
var sr = on.extend("Compare", { fields: ["expr", "ops"] });
var ar = on.extend("CompareOperand", { fields: ["expr", "type"] });
var or = on.extend("CallExtension", { init: function(e9, t3, n2, r2) {
  this.parent(), this.extName = e9.__name || e9, this.prop = t3, this.args = n2 || new ln(), this.contentArgs = r2 || [], this.autoescape = e9.autoescape;
}, fields: ["extName", "prop", "args", "contentArgs"] });
var cr = or.extend("CallExtensionAsync");
function lr(e9, t3, n2) {
  var r2 = e9.split("\n");
  r2.forEach((function(e10, i2) {
    e10 && (n2 && i2 > 0 || !n2) && Et.stdout.write(" ".repeat(t3));
    var s2 = i2 === r2.length - 1 ? "" : "\n";
    Et.stdout.write("" + e10 + s2);
  }));
}
var hr = { Node: on, Root: hn, NodeList: ln, Value: cn, Literal: un, Symbol: pn, Group: fn, Array: dn, Pair: En, Dict: mn, Output: Un, Capture: Hn, TemplateData: Gn, If: _n, IfAsync: An, InlineIf: gn, For: Nn, AsyncEach: Cn, AsyncAll: In, Macro: Sn, Caller: bn, Import: On, FromImport: yn, FunCall: Ln, Filter: kn, FilterAsync: vn, KeywordArgs: Dn, Block: Rn, Super: Mn, Extends: Pn, Include: xn, Set: wn, Switch: Bn, Case: Fn, LookupVal: Tn, BinOp: qn, In: Kn, Is: jn, Or: Vn, And: Wn, Not: Qn, Add: Xn, Concat: $n, Sub: zn, Mul: Jn, Div: Zn, FloorDiv: er, Mod: tr, Pow: nr, Neg: rr, Pos: ir, Compare: sr, CompareOperand: ar, CallExtension: or, CallExtensionAsync: cr, printNodes: function e5(t3, n2) {
  if (n2 = n2 || 0, lr(t3.typename + ": ", n2), t3 instanceof ln) lr("\n"), t3.children.forEach((function(t4) {
    e5(t4, n2 + 2);
  }));
  else if (t3 instanceof or) lr(t3.extName + "." + t3.prop + "\n"), t3.args && e5(t3.args, n2 + 2), t3.contentArgs && t3.contentArgs.forEach((function(t4) {
    e5(t4, n2 + 2);
  }));
  else {
    var r2 = [], i2 = null;
    t3.iterFields((function(e9, t4) {
      e9 instanceof on ? r2.push([t4, e9]) : (i2 = i2 || {})[t4] = e9;
    })), i2 ? lr(JSON.stringify(i2, null, 2) + "\n", null, true) : lr("\n"), r2.forEach((function(t4) {
      var r3 = t4[0], i3 = t4[1];
      lr("[" + r3 + "] =>", n2 + 2), e5(i3, n2 + 4);
    }));
  }
} };
function ur(e9, t3) {
  return ur = Object.setPrototypeOf || function(e10, t4) {
    return e10.__proto__ = t4, e10;
  }, ur(e9, t3);
}
hr.Node, hr.Root, hr.NodeList, hr.Value, hr.Literal, hr.Group, hr.Pair, hr.Dict, hr.Output, hr.Capture, hr.TemplateData, hr.If, hr.IfAsync, hr.InlineIf, hr.For, hr.AsyncEach, hr.AsyncAll, hr.Macro, hr.Caller, hr.Import, hr.FromImport, hr.FunCall, hr.Filter, hr.FilterAsync, hr.KeywordArgs, hr.Block, hr.Super, hr.Extends, hr.Include, hr.Switch, hr.Case, hr.LookupVal, hr.BinOp, hr.In, hr.Is, hr.Or, hr.And, hr.Not, hr.Add, hr.Concat, hr.Sub, hr.Mul, hr.Div, hr.FloorDiv, hr.Mod, hr.Pow, hr.Neg, hr.Pos, hr.Compare, hr.CompareOperand, hr.CallExtension, hr.CallExtensionAsync, hr.printNodes;
var pr = (function(e9) {
  var t3, n2;
  function r2() {
    return e9.apply(this, arguments) || this;
  }
  n2 = e9, (t3 = r2).prototype = Object.create(n2.prototype), t3.prototype.constructor = t3, ur(t3, n2);
  var i2 = r2.prototype;
  return i2.init = function(e10) {
    this.tokens = e10, this.peeked = null, this.breakOnBlocks = null, this.dropLeadingWhitespace = false, this.extensions = [];
  }, i2.nextToken = function(e10) {
    var t4;
    if (this.peeked) {
      if (e10 || this.peeked.type !== Vt.TOKEN_WHITESPACE) return t4 = this.peeked, this.peeked = null, t4;
      this.peeked = null;
    }
    if (t4 = this.tokens.nextToken(), !e10) for (; t4 && t4.type === Vt.TOKEN_WHITESPACE; ) t4 = this.tokens.nextToken();
    return t4;
  }, i2.peekToken = function() {
    return this.peeked = this.peeked || this.nextToken(), this.peeked;
  }, i2.pushToken = function(e10) {
    if (this.peeked) throw new Error("pushToken: can only push one token on between reads");
    this.peeked = e10;
  }, i2.error = function(e10, t4, n3) {
    if (void 0 === t4 || void 0 === n3) {
      var r3 = this.peekToken() || {};
      t4 = r3.lineno, n3 = r3.colno;
    }
    return void 0 !== t4 && (t4 += 1), void 0 !== n3 && (n3 += 1), new je.TemplateError(e10, t4, n3);
  }, i2.fail = function(e10, t4, n3) {
    throw this.error(e10, t4, n3);
  }, i2.skip = function(e10) {
    var t4 = this.nextToken();
    return !(!t4 || t4.type !== e10) || (this.pushToken(t4), false);
  }, i2.expect = function(e10) {
    var t4 = this.nextToken();
    return t4.type !== e10 && this.fail("expected " + e10 + ", got " + t4.type, t4.lineno, t4.colno), t4;
  }, i2.skipValue = function(e10, t4) {
    var n3 = this.nextToken();
    return !(!n3 || n3.type !== e10 || n3.value !== t4) || (this.pushToken(n3), false);
  }, i2.skipSymbol = function(e10) {
    return this.skipValue(Vt.TOKEN_SYMBOL, e10);
  }, i2.advanceAfterBlockEnd = function(e10) {
    var t4;
    return e10 || ((t4 = this.peekToken()) || this.fail("unexpected end of file"), t4.type !== Vt.TOKEN_SYMBOL && this.fail("advanceAfterBlockEnd: expected symbol token or explicit name to be passed"), e10 = this.nextToken().value), (t4 = this.nextToken()) && t4.type === Vt.TOKEN_BLOCK_END ? "-" === t4.value.charAt(0) && (this.dropLeadingWhitespace = true) : this.fail("expected block end in " + e10 + " statement"), t4;
  }, i2.advanceAfterVariableEnd = function() {
    var e10 = this.nextToken();
    e10 && e10.type === Vt.TOKEN_VARIABLE_END ? this.dropLeadingWhitespace = "-" === e10.value.charAt(e10.value.length - this.tokens.tags.VARIABLE_END.length - 1) : (this.pushToken(e10), this.fail("expected variable end"));
  }, i2.parseFor = function() {
    var e10, t4, n3 = this.peekToken();
    if (this.skipSymbol("for") ? (e10 = new hr.For(n3.lineno, n3.colno), t4 = "endfor") : this.skipSymbol("asyncEach") ? (e10 = new hr.AsyncEach(n3.lineno, n3.colno), t4 = "endeach") : this.skipSymbol("asyncAll") ? (e10 = new hr.AsyncAll(n3.lineno, n3.colno), t4 = "endall") : this.fail("parseFor: expected for{Async}", n3.lineno, n3.colno), e10.name = this.parsePrimary(), e10.name instanceof hr.Symbol || this.fail("parseFor: variable name expected for loop"), this.peekToken().type === Vt.TOKEN_COMMA) {
      var r3 = e10.name;
      for (e10.name = new hr.Array(r3.lineno, r3.colno), e10.name.addChild(r3); this.skip(Vt.TOKEN_COMMA); ) {
        var i3 = this.parsePrimary();
        e10.name.addChild(i3);
      }
    }
    return this.skipSymbol("in") || this.fail('parseFor: expected "in" keyword for loop', n3.lineno, n3.colno), e10.arr = this.parseExpression(), this.advanceAfterBlockEnd(n3.value), e10.body = this.parseUntilBlocks(t4, "else"), this.skipSymbol("else") && (this.advanceAfterBlockEnd("else"), e10.else_ = this.parseUntilBlocks(t4)), this.advanceAfterBlockEnd(), e10;
  }, i2.parseMacro = function() {
    var e10 = this.peekToken();
    this.skipSymbol("macro") || this.fail("expected macro");
    var t4 = this.parsePrimary(true), n3 = this.parseSignature(), r3 = new hr.Macro(e10.lineno, e10.colno, t4, n3);
    return this.advanceAfterBlockEnd(e10.value), r3.body = this.parseUntilBlocks("endmacro"), this.advanceAfterBlockEnd(), r3;
  }, i2.parseCall = function() {
    var e10 = this.peekToken();
    this.skipSymbol("call") || this.fail("expected call");
    var t4 = this.parseSignature(true) || new hr.NodeList(), n3 = this.parsePrimary();
    this.advanceAfterBlockEnd(e10.value);
    var r3 = this.parseUntilBlocks("endcall");
    this.advanceAfterBlockEnd();
    var i3 = new hr.Symbol(e10.lineno, e10.colno, "caller"), s2 = new hr.Caller(e10.lineno, e10.colno, i3, t4, r3), a2 = n3.args.children;
    return a2[a2.length - 1] instanceof hr.KeywordArgs || a2.push(new hr.KeywordArgs()), a2[a2.length - 1].addChild(new hr.Pair(e10.lineno, e10.colno, i3, s2)), new hr.Output(e10.lineno, e10.colno, [n3]);
  }, i2.parseWithContext = function() {
    var e10 = this.peekToken(), t4 = null;
    return this.skipSymbol("with") ? t4 = true : this.skipSymbol("without") && (t4 = false), null !== t4 && (this.skipSymbol("context") || this.fail("parseFrom: expected context after with/without", e10.lineno, e10.colno)), t4;
  }, i2.parseImport = function() {
    var e10 = this.peekToken();
    this.skipSymbol("import") || this.fail("parseImport: expected import", e10.lineno, e10.colno);
    var t4 = this.parseExpression();
    this.skipSymbol("as") || this.fail('parseImport: expected "as" keyword', e10.lineno, e10.colno);
    var n3 = this.parseExpression(), r3 = this.parseWithContext(), i3 = new hr.Import(e10.lineno, e10.colno, t4, n3, r3);
    return this.advanceAfterBlockEnd(e10.value), i3;
  }, i2.parseFrom = function() {
    var e10 = this.peekToken();
    this.skipSymbol("from") || this.fail("parseFrom: expected from");
    var t4 = this.parseExpression();
    this.skipSymbol("import") || this.fail("parseFrom: expected import", e10.lineno, e10.colno);
    for (var n3, r3 = new hr.NodeList(); ; ) {
      var i3 = this.peekToken();
      if (i3.type === Vt.TOKEN_BLOCK_END) {
        r3.children.length || this.fail("parseFrom: Expected at least one import name", e10.lineno, e10.colno), "-" === i3.value.charAt(0) && (this.dropLeadingWhitespace = true), this.nextToken();
        break;
      }
      r3.children.length > 0 && !this.skip(Vt.TOKEN_COMMA) && this.fail("parseFrom: expected comma", e10.lineno, e10.colno);
      var s2 = this.parsePrimary();
      if ("_" === s2.value.charAt(0) && this.fail("parseFrom: names starting with an underscore cannot be imported", s2.lineno, s2.colno), this.skipSymbol("as")) {
        var a2 = this.parsePrimary();
        r3.addChild(new hr.Pair(s2.lineno, s2.colno, s2, a2));
      } else r3.addChild(s2);
      n3 = this.parseWithContext();
    }
    return new hr.FromImport(e10.lineno, e10.colno, t4, r3, n3);
  }, i2.parseBlock = function() {
    var e10 = this.peekToken();
    this.skipSymbol("block") || this.fail("parseBlock: expected block", e10.lineno, e10.colno);
    var t4 = new hr.Block(e10.lineno, e10.colno);
    t4.name = this.parsePrimary(), t4.name instanceof hr.Symbol || this.fail("parseBlock: variable name expected", e10.lineno, e10.colno), this.advanceAfterBlockEnd(e10.value), t4.body = this.parseUntilBlocks("endblock"), this.skipSymbol("endblock"), this.skipSymbol(t4.name.value);
    var n3 = this.peekToken();
    return n3 || this.fail("parseBlock: expected endblock, got end of file"), this.advanceAfterBlockEnd(n3.value), t4;
  }, i2.parseExtends = function() {
    var e10 = "extends", t4 = this.peekToken();
    this.skipSymbol(e10) || this.fail("parseTemplateRef: expected extends");
    var n3 = new hr.Extends(t4.lineno, t4.colno);
    return n3.template = this.parseExpression(), this.advanceAfterBlockEnd(t4.value), n3;
  }, i2.parseInclude = function() {
    var e10 = "include", t4 = this.peekToken();
    this.skipSymbol(e10) || this.fail("parseInclude: expected include");
    var n3 = new hr.Include(t4.lineno, t4.colno);
    return n3.template = this.parseExpression(), this.skipSymbol("ignore") && this.skipSymbol("missing") && (n3.ignoreMissing = true), this.advanceAfterBlockEnd(t4.value), n3;
  }, i2.parseIf = function() {
    var e10, t4 = this.peekToken();
    this.skipSymbol("if") || this.skipSymbol("elif") || this.skipSymbol("elseif") ? e10 = new hr.If(t4.lineno, t4.colno) : this.skipSymbol("ifAsync") ? e10 = new hr.IfAsync(t4.lineno, t4.colno) : this.fail("parseIf: expected if, elif, or elseif", t4.lineno, t4.colno), e10.cond = this.parseExpression(), this.advanceAfterBlockEnd(t4.value), e10.body = this.parseUntilBlocks("elif", "elseif", "else", "endif");
    var n3 = this.peekToken();
    switch (n3 && n3.value) {
      case "elseif":
      case "elif":
        e10.else_ = this.parseIf();
        break;
      case "else":
        this.advanceAfterBlockEnd(), e10.else_ = this.parseUntilBlocks("endif"), this.advanceAfterBlockEnd();
        break;
      case "endif":
        e10.else_ = null, this.advanceAfterBlockEnd();
        break;
      default:
        this.fail("parseIf: expected elif, else, or endif, got end of file");
    }
    return e10;
  }, i2.parseSet = function() {
    var e10 = this.peekToken();
    this.skipSymbol("set") || this.fail("parseSet: expected set", e10.lineno, e10.colno);
    for (var t4, n3 = new hr.Set(e10.lineno, e10.colno, []); (t4 = this.parsePrimary()) && (n3.targets.push(t4), this.skip(Vt.TOKEN_COMMA)); ) ;
    return this.skipValue(Vt.TOKEN_OPERATOR, "=") ? (n3.value = this.parseExpression(), this.advanceAfterBlockEnd(e10.value)) : this.skip(Vt.TOKEN_BLOCK_END) ? (n3.body = new hr.Capture(e10.lineno, e10.colno, this.parseUntilBlocks("endset")), n3.value = null, this.advanceAfterBlockEnd()) : this.fail("parseSet: expected = or block end in set tag", e10.lineno, e10.colno), n3;
  }, i2.parseSwitch = function() {
    var e10 = "switch", t4 = "endswitch", n3 = "case", r3 = "default", i3 = this.peekToken();
    this.skipSymbol(e10) || this.skipSymbol(n3) || this.skipSymbol(r3) || this.fail('parseSwitch: expected "switch," "case" or "default"', i3.lineno, i3.colno);
    var s2 = this.parseExpression();
    this.advanceAfterBlockEnd(e10), this.parseUntilBlocks(n3, r3, t4);
    var a2, o2 = this.peekToken(), c2 = [];
    do {
      this.skipSymbol(n3);
      var l2 = this.parseExpression();
      this.advanceAfterBlockEnd(e10);
      var h2 = this.parseUntilBlocks(n3, r3, t4);
      c2.push(new hr.Case(o2.line, o2.col, l2, h2)), o2 = this.peekToken();
    } while (o2 && o2.value === n3);
    switch (o2.value) {
      case r3:
        this.advanceAfterBlockEnd(), a2 = this.parseUntilBlocks(t4), this.advanceAfterBlockEnd();
        break;
      case t4:
        this.advanceAfterBlockEnd();
        break;
      default:
        this.fail('parseSwitch: expected "case," "default" or "endswitch," got EOF.');
    }
    return new hr.Switch(i3.lineno, i3.colno, s2, c2, a2);
  }, i2.parseStatement = function() {
    var e10 = this.peekToken();
    if (e10.type !== Vt.TOKEN_SYMBOL && this.fail("tag name expected", e10.lineno, e10.colno), this.breakOnBlocks && -1 !== je.indexOf(this.breakOnBlocks, e10.value)) return null;
    switch (e10.value) {
      case "raw":
        return this.parseRaw();
      case "verbatim":
        return this.parseRaw("verbatim");
      case "if":
      case "ifAsync":
        return this.parseIf();
      case "for":
      case "asyncEach":
      case "asyncAll":
        return this.parseFor();
      case "block":
        return this.parseBlock();
      case "extends":
        return this.parseExtends();
      case "include":
        return this.parseInclude();
      case "set":
        return this.parseSet();
      case "macro":
        return this.parseMacro();
      case "call":
        return this.parseCall();
      case "import":
        return this.parseImport();
      case "from":
        return this.parseFrom();
      case "filter":
        return this.parseFilterStatement();
      case "switch":
        return this.parseSwitch();
      default:
        if (this.extensions.length) for (var t4 = 0; t4 < this.extensions.length; t4++) {
          var n3 = this.extensions[t4];
          if (-1 !== je.indexOf(n3.tags || [], e10.value)) return n3.parse(this, hr, Vt);
        }
        this.fail("unknown block tag: " + e10.value, e10.lineno, e10.colno);
    }
  }, i2.parseRaw = function(e10) {
    for (var t4 = "end" + (e10 = e10 || "raw"), n3 = new RegExp("([\\s\\S]*?){%\\s*(" + e10 + "|" + t4 + ")\\s*(?=%})%}"), r3 = 1, i3 = "", s2 = null, a2 = this.advanceAfterBlockEnd(); (s2 = this.tokens._extractRegex(n3)) && r3 > 0; ) {
      var o2 = s2[0], c2 = s2[1], l2 = s2[2];
      l2 === e10 ? r3 += 1 : l2 === t4 && (r3 -= 1), 0 === r3 ? (i3 += c2, this.tokens.backN(o2.length - c2.length)) : i3 += o2;
    }
    return new hr.Output(a2.lineno, a2.colno, [new hr.TemplateData(a2.lineno, a2.colno, i3)]);
  }, i2.parsePostfix = function(e10) {
    for (var t4, n3 = this.peekToken(); n3; ) {
      if (n3.type === Vt.TOKEN_LEFT_PAREN) e10 = new hr.FunCall(n3.lineno, n3.colno, e10, this.parseSignature());
      else if (n3.type === Vt.TOKEN_LEFT_BRACKET) (t4 = this.parseAggregate()).children.length > 1 && this.fail("invalid index"), e10 = new hr.LookupVal(n3.lineno, n3.colno, e10, t4.children[0]);
      else {
        if (n3.type !== Vt.TOKEN_OPERATOR || "." !== n3.value) break;
        this.nextToken();
        var r3 = this.nextToken();
        r3.type !== Vt.TOKEN_SYMBOL && this.fail("expected name as lookup value, got " + r3.value, r3.lineno, r3.colno), t4 = new hr.Literal(r3.lineno, r3.colno, r3.value), e10 = new hr.LookupVal(n3.lineno, n3.colno, e10, t4);
      }
      n3 = this.peekToken();
    }
    return e10;
  }, i2.parseExpression = function() {
    return this.parseInlineIf();
  }, i2.parseInlineIf = function() {
    var e10 = this.parseOr();
    if (this.skipSymbol("if")) {
      var t4 = this.parseOr(), n3 = e10;
      (e10 = new hr.InlineIf(e10.lineno, e10.colno)).body = n3, e10.cond = t4, this.skipSymbol("else") ? e10.else_ = this.parseOr() : e10.else_ = null;
    }
    return e10;
  }, i2.parseOr = function() {
    for (var e10 = this.parseAnd(); this.skipSymbol("or"); ) {
      var t4 = this.parseAnd();
      e10 = new hr.Or(e10.lineno, e10.colno, e10, t4);
    }
    return e10;
  }, i2.parseAnd = function() {
    for (var e10 = this.parseNot(); this.skipSymbol("and"); ) {
      var t4 = this.parseNot();
      e10 = new hr.And(e10.lineno, e10.colno, e10, t4);
    }
    return e10;
  }, i2.parseNot = function() {
    var e10 = this.peekToken();
    return this.skipSymbol("not") ? new hr.Not(e10.lineno, e10.colno, this.parseNot()) : this.parseIn();
  }, i2.parseIn = function() {
    for (var e10 = this.parseIs(); ; ) {
      var t4 = this.nextToken();
      if (!t4) break;
      var n3 = t4.type === Vt.TOKEN_SYMBOL && "not" === t4.value;
      if (n3 || this.pushToken(t4), !this.skipSymbol("in")) {
        n3 && this.pushToken(t4);
        break;
      }
      var r3 = this.parseIs();
      e10 = new hr.In(e10.lineno, e10.colno, e10, r3), n3 && (e10 = new hr.Not(e10.lineno, e10.colno, e10));
    }
    return e10;
  }, i2.parseIs = function() {
    var e10 = this.parseCompare();
    if (this.skipSymbol("is")) {
      var t4 = this.skipSymbol("not"), n3 = this.parseCompare();
      e10 = new hr.Is(e10.lineno, e10.colno, e10, n3), t4 && (e10 = new hr.Not(e10.lineno, e10.colno, e10));
    }
    return e10;
  }, i2.parseCompare = function() {
    for (var e10 = ["==", "===", "!=", "!==", "<", ">", "<=", ">="], t4 = this.parseConcat(), n3 = []; ; ) {
      var r3 = this.nextToken();
      if (!r3) break;
      if (-1 === e10.indexOf(r3.value)) {
        this.pushToken(r3);
        break;
      }
      n3.push(new hr.CompareOperand(r3.lineno, r3.colno, this.parseConcat(), r3.value));
    }
    return n3.length ? new hr.Compare(n3[0].lineno, n3[0].colno, t4, n3) : t4;
  }, i2.parseConcat = function() {
    for (var e10 = this.parseAdd(); this.skipValue(Vt.TOKEN_TILDE, "~"); ) {
      var t4 = this.parseAdd();
      e10 = new hr.Concat(e10.lineno, e10.colno, e10, t4);
    }
    return e10;
  }, i2.parseAdd = function() {
    for (var e10 = this.parseSub(); this.skipValue(Vt.TOKEN_OPERATOR, "+"); ) {
      var t4 = this.parseSub();
      e10 = new hr.Add(e10.lineno, e10.colno, e10, t4);
    }
    return e10;
  }, i2.parseSub = function() {
    for (var e10 = this.parseMul(); this.skipValue(Vt.TOKEN_OPERATOR, "-"); ) {
      var t4 = this.parseMul();
      e10 = new hr.Sub(e10.lineno, e10.colno, e10, t4);
    }
    return e10;
  }, i2.parseMul = function() {
    for (var e10 = this.parseDiv(); this.skipValue(Vt.TOKEN_OPERATOR, "*"); ) {
      var t4 = this.parseDiv();
      e10 = new hr.Mul(e10.lineno, e10.colno, e10, t4);
    }
    return e10;
  }, i2.parseDiv = function() {
    for (var e10 = this.parseFloorDiv(); this.skipValue(Vt.TOKEN_OPERATOR, "/"); ) {
      var t4 = this.parseFloorDiv();
      e10 = new hr.Div(e10.lineno, e10.colno, e10, t4);
    }
    return e10;
  }, i2.parseFloorDiv = function() {
    for (var e10 = this.parseMod(); this.skipValue(Vt.TOKEN_OPERATOR, "//"); ) {
      var t4 = this.parseMod();
      e10 = new hr.FloorDiv(e10.lineno, e10.colno, e10, t4);
    }
    return e10;
  }, i2.parseMod = function() {
    for (var e10 = this.parsePow(); this.skipValue(Vt.TOKEN_OPERATOR, "%"); ) {
      var t4 = this.parsePow();
      e10 = new hr.Mod(e10.lineno, e10.colno, e10, t4);
    }
    return e10;
  }, i2.parsePow = function() {
    for (var e10 = this.parseUnary(); this.skipValue(Vt.TOKEN_OPERATOR, "**"); ) {
      var t4 = this.parseUnary();
      e10 = new hr.Pow(e10.lineno, e10.colno, e10, t4);
    }
    return e10;
  }, i2.parseUnary = function(e10) {
    var t4, n3 = this.peekToken();
    return t4 = this.skipValue(Vt.TOKEN_OPERATOR, "-") ? new hr.Neg(n3.lineno, n3.colno, this.parseUnary(true)) : this.skipValue(Vt.TOKEN_OPERATOR, "+") ? new hr.Pos(n3.lineno, n3.colno, this.parseUnary(true)) : this.parsePrimary(), e10 || (t4 = this.parseFilter(t4)), t4;
  }, i2.parsePrimary = function(e10) {
    var t4, n3 = this.nextToken(), r3 = null;
    if (n3 ? n3.type === Vt.TOKEN_STRING ? t4 = n3.value : n3.type === Vt.TOKEN_INT ? t4 = parseInt(n3.value, 10) : n3.type === Vt.TOKEN_FLOAT ? t4 = parseFloat(n3.value) : n3.type === Vt.TOKEN_BOOLEAN ? "true" === n3.value ? t4 = true : "false" === n3.value ? t4 = false : this.fail("invalid boolean: " + n3.value, n3.lineno, n3.colno) : n3.type === Vt.TOKEN_NONE ? t4 = null : n3.type === Vt.TOKEN_REGEX && (t4 = new RegExp(n3.value.body, n3.value.flags)) : this.fail("expected expression, got end of file"), void 0 !== t4 ? r3 = new hr.Literal(n3.lineno, n3.colno, t4) : n3.type === Vt.TOKEN_SYMBOL ? r3 = new hr.Symbol(n3.lineno, n3.colno, n3.value) : (this.pushToken(n3), r3 = this.parseAggregate()), e10 || (r3 = this.parsePostfix(r3)), r3) return r3;
    throw this.error("unexpected token: " + n3.value, n3.lineno, n3.colno);
  }, i2.parseFilterName = function() {
    for (var e10 = this.expect(Vt.TOKEN_SYMBOL), t4 = e10.value; this.skipValue(Vt.TOKEN_OPERATOR, "."); ) t4 += "." + this.expect(Vt.TOKEN_SYMBOL).value;
    return new hr.Symbol(e10.lineno, e10.colno, t4);
  }, i2.parseFilterArgs = function(e10) {
    return this.peekToken().type === Vt.TOKEN_LEFT_PAREN ? this.parsePostfix(e10).args.children : [];
  }, i2.parseFilter = function(e10) {
    for (; this.skip(Vt.TOKEN_PIPE); ) {
      var t4 = this.parseFilterName();
      e10 = new hr.Filter(t4.lineno, t4.colno, t4, new hr.NodeList(t4.lineno, t4.colno, [e10].concat(this.parseFilterArgs(e10))));
    }
    return e10;
  }, i2.parseFilterStatement = function() {
    var e10 = this.peekToken();
    this.skipSymbol("filter") || this.fail("parseFilterStatement: expected filter");
    var t4 = this.parseFilterName(), n3 = this.parseFilterArgs(t4);
    this.advanceAfterBlockEnd(e10.value);
    var r3 = new hr.Capture(t4.lineno, t4.colno, this.parseUntilBlocks("endfilter"));
    this.advanceAfterBlockEnd();
    var i3 = new hr.Filter(t4.lineno, t4.colno, t4, new hr.NodeList(t4.lineno, t4.colno, [r3].concat(n3)));
    return new hr.Output(t4.lineno, t4.colno, [i3]);
  }, i2.parseAggregate = function() {
    var e10, t4 = this.nextToken();
    switch (t4.type) {
      case Vt.TOKEN_LEFT_PAREN:
        e10 = new hr.Group(t4.lineno, t4.colno);
        break;
      case Vt.TOKEN_LEFT_BRACKET:
        e10 = new hr.Array(t4.lineno, t4.colno);
        break;
      case Vt.TOKEN_LEFT_CURLY:
        e10 = new hr.Dict(t4.lineno, t4.colno);
        break;
      default:
        return null;
    }
    for (; ; ) {
      var n3 = this.peekToken().type;
      if (n3 === Vt.TOKEN_RIGHT_PAREN || n3 === Vt.TOKEN_RIGHT_BRACKET || n3 === Vt.TOKEN_RIGHT_CURLY) {
        this.nextToken();
        break;
      }
      if (e10.children.length > 0 && (this.skip(Vt.TOKEN_COMMA) || this.fail("parseAggregate: expected comma after expression", t4.lineno, t4.colno)), e10 instanceof hr.Dict) {
        var r3 = this.parsePrimary();
        this.skip(Vt.TOKEN_COLON) || this.fail("parseAggregate: expected colon after dict key", t4.lineno, t4.colno);
        var i3 = this.parseExpression();
        e10.addChild(new hr.Pair(r3.lineno, r3.colno, r3, i3));
      } else {
        var s2 = this.parseExpression();
        e10.addChild(s2);
      }
    }
    return e10;
  }, i2.parseSignature = function(e10, t4) {
    var n3 = this.peekToken();
    if (!t4 && n3.type !== Vt.TOKEN_LEFT_PAREN) {
      if (e10) return null;
      this.fail("expected arguments", n3.lineno, n3.colno);
    }
    n3.type === Vt.TOKEN_LEFT_PAREN && (n3 = this.nextToken());
    for (var r3 = new hr.NodeList(n3.lineno, n3.colno), i3 = new hr.KeywordArgs(n3.lineno, n3.colno), s2 = false; ; ) {
      if (n3 = this.peekToken(), !t4 && n3.type === Vt.TOKEN_RIGHT_PAREN) {
        this.nextToken();
        break;
      }
      if (t4 && n3.type === Vt.TOKEN_BLOCK_END) break;
      if (s2 && !this.skip(Vt.TOKEN_COMMA)) this.fail("parseSignature: expected comma after expression", n3.lineno, n3.colno);
      else {
        var a2 = this.parseExpression();
        this.skipValue(Vt.TOKEN_OPERATOR, "=") ? i3.addChild(new hr.Pair(a2.lineno, a2.colno, a2, this.parseExpression())) : r3.addChild(a2);
      }
      s2 = true;
    }
    return i3.children.length && r3.addChild(i3), r3;
  }, i2.parseUntilBlocks = function() {
    for (var e10 = this.breakOnBlocks, t4 = arguments.length, n3 = new Array(t4), r3 = 0; r3 < t4; r3++) n3[r3] = arguments[r3];
    this.breakOnBlocks = n3;
    var i3 = this.parse();
    return this.breakOnBlocks = e10, i3;
  }, i2.parseNodes = function() {
    for (var e10, t4 = []; e10 = this.nextToken(); ) if (e10.type === Vt.TOKEN_DATA) {
      var n3 = e10.value, r3 = this.peekToken(), i3 = r3 && r3.value;
      this.dropLeadingWhitespace && (n3 = n3.replace(/^\s*/, ""), this.dropLeadingWhitespace = false), r3 && (r3.type === Vt.TOKEN_BLOCK_START && "-" === i3.charAt(i3.length - 1) || r3.type === Vt.TOKEN_VARIABLE_START && "-" === i3.charAt(this.tokens.tags.VARIABLE_START.length) || r3.type === Vt.TOKEN_COMMENT && "-" === i3.charAt(this.tokens.tags.COMMENT_START.length)) && (n3 = n3.replace(/\s*$/, "")), t4.push(new hr.Output(e10.lineno, e10.colno, [new hr.TemplateData(e10.lineno, e10.colno, n3)]));
    } else if (e10.type === Vt.TOKEN_BLOCK_START) {
      this.dropLeadingWhitespace = false;
      var s2 = this.parseStatement();
      if (!s2) break;
      t4.push(s2);
    } else if (e10.type === Vt.TOKEN_VARIABLE_START) {
      var a2 = this.parseExpression();
      this.dropLeadingWhitespace = false, this.advanceAfterVariableEnd(), t4.push(new hr.Output(e10.lineno, e10.colno, [a2]));
    } else e10.type === Vt.TOKEN_COMMENT ? this.dropLeadingWhitespace = "-" === e10.value.charAt(e10.value.length - this.tokens.tags.COMMENT_END.length - 1) : this.fail("Unexpected token at top-level: " + e10.type, e10.lineno, e10.colno);
    return t4;
  }, i2.parse = function() {
    return new hr.NodeList(0, 0, this.parseNodes());
  }, i2.parseAsRoot = function() {
    return new hr.Root(0, 0, this.parseNodes());
  }, r2;
})(en.Obj);
var fr = { parse: function(e9, t3, n2) {
  var r2 = new pr(Vt.lex(e9, n2));
  return void 0 !== t3 && (r2.extensions = t3), r2.parseAsRoot();
}, Parser: pr };
var dr = 0;
function Er() {
  return "hole_" + dr++;
}
function mr(e9, t3) {
  for (var n2 = null, r2 = 0; r2 < e9.length; r2++) {
    var i2 = t3(e9[r2]);
    i2 !== e9[r2] && (n2 || (n2 = e9.slice()), n2[r2] = i2);
  }
  return n2 || e9;
}
function Tr(e9, t3, n2) {
  if (!(e9 instanceof hr.Node)) return e9;
  if (!n2) {
    var r2 = t3(e9);
    if (r2 && r2 !== e9) return r2;
  }
  if (e9 instanceof hr.NodeList) {
    var i2 = mr(e9.children, (function(e10) {
      return Tr(e10, t3, n2);
    }));
    i2 !== e9.children && (e9 = new hr[e9.typename](e9.lineno, e9.colno, i2));
  } else if (e9 instanceof hr.CallExtension) {
    var s2 = Tr(e9.args, t3, n2), a2 = mr(e9.contentArgs, (function(e10) {
      return Tr(e10, t3, n2);
    }));
    s2 === e9.args && a2 === e9.contentArgs || (e9 = new hr[e9.typename](e9.extName, e9.prop, s2, a2));
  } else {
    var o2 = e9.fields.map((function(t4) {
      return e9[t4];
    })), c2 = mr(o2, (function(e10) {
      return Tr(e10, t3, n2);
    }));
    c2 !== o2 && (e9 = new hr[e9.typename](e9.lineno, e9.colno), c2.forEach((function(t4, n3) {
      e9[e9.fields[n3]] = t4;
    })));
  }
  return n2 && t3(e9) || e9;
}
function _r(e9, t3) {
  return Tr(e9, t3, true);
}
function Ar(e9, t3, n2) {
  var r2 = [], i2 = _r(n2 ? e9[n2] : e9, (function(e10) {
    var n3;
    return e10 instanceof hr.Block ? e10 : ((e10 instanceof hr.Filter && -1 !== je.indexOf(t3, e10.name.value) || e10 instanceof hr.CallExtensionAsync) && (n3 = new hr.Symbol(e10.lineno, e10.colno, Er()), r2.push(new hr.FilterAsync(e10.lineno, e10.colno, e10.name, e10.args, n3))), n3);
  }));
  return n2 ? e9[n2] = i2 : e9 = i2, r2.length ? (r2.push(e9), new hr.NodeList(e9.lineno, e9.colno, r2)) : e9;
}
function gr(e9, t3) {
  return (function(e10) {
    return _r(e10, (function(e11) {
      if (e11 instanceof hr.If || e11 instanceof hr.For) {
        var t4 = false;
        if (Tr(e11, (function(e12) {
          if (e12 instanceof hr.FilterAsync || e12 instanceof hr.IfAsync || e12 instanceof hr.AsyncEach || e12 instanceof hr.AsyncAll || e12 instanceof hr.CallExtensionAsync) return t4 = true, e12;
        })), t4) {
          if (e11 instanceof hr.If) return new hr.IfAsync(e11.lineno, e11.colno, e11.cond, e11.body, e11.else_);
          if (e11 instanceof hr.For && !(e11 instanceof hr.AsyncAll)) return new hr.AsyncEach(e11.lineno, e11.colno, e11.arr, e11.name, e11.body, e11.else_);
        }
      }
    }));
  })((function(e10) {
    return Tr(e10, (function(e11) {
      if (e11 instanceof hr.Block) {
        var t4 = false, n2 = Er();
        e11.body = Tr(e11.body, (function(e12) {
          if (e12 instanceof hr.FunCall && "super" === e12.name.value) return t4 = true, new hr.Symbol(e12.lineno, e12.colno, n2);
        })), t4 && e11.body.children.unshift(new hr.Super(0, 0, e11.name, new hr.Symbol(0, 0, n2)));
      }
    }));
  })((function(e10, t4) {
    return _r(e10, (function(e11) {
      return e11 instanceof hr.Output ? Ar(e11, t4) : e11 instanceof hr.Set ? Ar(e11, t4, "value") : e11 instanceof hr.For ? Ar(e11, t4, "arr") : e11 instanceof hr.If ? Ar(e11, t4, "cond") : e11 instanceof hr.CallExtension ? Ar(e11, t4, "args") : void 0;
    }));
  })(e9, t3)));
}
var Nr = { transform: function(e9, t3) {
  return gr(e9, t3 || []);
} };
var Cr = Array.from;
var Ir = "function" == typeof Symbol && Symbol.iterator && "function" == typeof Cr;
var Sr = (function() {
  function e9(e10, t4) {
    this.variables = /* @__PURE__ */ Object.create(null), this.parent = e10, this.topLevel = false, this.isolateWrites = t4;
  }
  var t3 = e9.prototype;
  return t3.set = function(e10, t4, n2) {
    var r2 = e10.split("."), i2 = this.variables, s2 = this;
    if (n2 && (s2 = this.resolve(r2[0], true))) s2.set(e10, t4);
    else {
      for (var a2 = 0; a2 < r2.length - 1; a2++) {
        var o2 = r2[a2];
        i2[o2] || (i2[o2] = {}), i2 = i2[o2];
      }
      i2[r2[r2.length - 1]] = t4;
    }
  }, t3.get = function(e10) {
    var t4 = this.variables[e10];
    return void 0 !== t4 ? t4 : null;
  }, t3.lookup = function(e10) {
    var t4 = this.parent, n2 = this.variables[e10];
    return void 0 !== n2 ? n2 : t4 && t4.lookup(e10);
  }, t3.resolve = function(e10, t4) {
    var n2 = t4 && this.isolateWrites ? void 0 : this.parent;
    return void 0 !== this.variables[e10] ? this : n2 && n2.resolve(e10);
  }, t3.push = function(t4) {
    return new e9(this, t4);
  }, t3.pop = function() {
    return this.parent;
  }, e9;
})();
function br(e9) {
  return e9 && Object.prototype.hasOwnProperty.call(e9, "__keywords");
}
function Or(e9) {
  var t3 = e9.length;
  if (t3) {
    var n2 = e9[t3 - 1];
    if (br(n2)) return n2;
  }
  return {};
}
function yr(e9) {
  var t3 = e9.length;
  return 0 === t3 ? 0 : br(e9[t3 - 1]) ? t3 - 1 : t3;
}
function Lr(e9) {
  if ("string" != typeof e9) return e9;
  this.val = e9, Object.defineProperty(this, "length", { writable: true, configurable: true, value: e9.length });
}
Lr.prototype = Object.create(String.prototype, { length: { writable: true, configurable: true, value: 0 } }), Lr.prototype.valueOf = function() {
  return this.val;
}, Lr.prototype.toString = function() {
  return this.val;
};
var kr = { Frame: Sr, makeMacro: function(e9, t3, n2) {
  return function() {
    for (var r2 = arguments.length, i2 = new Array(r2), s2 = 0; s2 < r2; s2++) i2[s2] = arguments[s2];
    var a2, o2 = yr(i2), c2 = Or(i2);
    if (o2 > e9.length) a2 = i2.slice(0, e9.length), i2.slice(a2.length, o2).forEach((function(e10, n3) {
      n3 < t3.length && (c2[t3[n3]] = e10);
    })), a2.push(c2);
    else if (o2 < e9.length) {
      a2 = i2.slice(0, o2);
      for (var l2 = o2; l2 < e9.length; l2++) {
        var h2 = e9[l2];
        a2.push(c2[h2]), delete c2[h2];
      }
      a2.push(c2);
    } else a2 = i2;
    return n2.apply(this, a2);
  };
}, makeKeywordArgs: function(e9) {
  return e9.__keywords = true, e9;
}, numArgs: yr, suppressValue: function(e9, t3) {
  return "object" == typeof (e9 = null != e9 ? e9 : "") ? new Lr(JSON.stringify(e9).toString()) : (!t3 || e9 instanceof Lr || (e9 = je.escape(e9.toString())), e9);
}, ensureDefined: function(e9, t3, n2) {
  if (null == e9) throw new je.TemplateError("attempted to output null or undefined value", t3 + 1, n2 + 1);
  return e9;
}, memberLookup: function(e9, t3) {
  if (null != e9) return "function" == typeof e9[t3] ? function() {
    for (var n2 = arguments.length, r2 = new Array(n2), i2 = 0; i2 < n2; i2++) r2[i2] = arguments[i2];
    return e9[t3].apply(e9, r2);
  } : e9[t3];
}, contextOrFrameLookup: function(e9, t3, n2) {
  var r2 = t3.lookup(n2);
  return void 0 !== r2 ? r2 : e9.lookup(n2);
}, callWrap: function(e9, t3, n2, r2) {
  if (!e9) throw new Error("Unable to call `" + t3 + "`, which is undefined or falsey");
  if ("function" != typeof e9) throw new Error("Unable to call `" + t3 + "`, which is not a function");
  return e9.apply(n2, r2);
}, handleError: function(e9, t3, n2) {
  return e9.lineno ? e9 : new je.TemplateError(e9, t3, n2);
}, isArray: je.isArray, keys: je.keys, SafeString: Lr, copySafeness: function(e9, t3) {
  return e9 instanceof Lr ? new Lr(t3) : t3.toString();
}, markSafe: function(e9) {
  var t3 = typeof e9;
  return "string" === t3 ? new Lr(e9) : "function" !== t3 ? e9 : function(t4) {
    var n2 = e9.apply(this, arguments);
    return "string" == typeof n2 ? new Lr(n2) : n2;
  };
}, asyncEach: function(e9, t3, n2, r2) {
  if (je.isArray(e9)) {
    var i2 = e9.length;
    je.asyncIter(e9, (function(e10, r3, s2) {
      switch (t3) {
        case 1:
          n2(e10, r3, i2, s2);
          break;
        case 2:
          n2(e10[0], e10[1], r3, i2, s2);
          break;
        case 3:
          n2(e10[0], e10[1], e10[2], r3, i2, s2);
          break;
        default:
          e10.push(r3, i2, s2), n2.apply(this, e10);
      }
    }), r2);
  } else je.asyncFor(e9, (function(e10, t4, r3, i3, s2) {
    n2(e10, t4, r3, i3, s2);
  }), r2);
}, asyncAll: function(e9, t3, n2, r2) {
  var i2, s2, a2 = 0;
  function o2(e10, t4) {
    a2++, s2[e10] = t4, a2 === i2 && r2(null, s2.join(""));
  }
  if (je.isArray(e9)) if (i2 = e9.length, s2 = new Array(i2), 0 === i2) r2(null, "");
  else for (var c2 = 0; c2 < e9.length; c2++) {
    var l2 = e9[c2];
    switch (t3) {
      case 1:
        n2(l2, c2, i2, o2);
        break;
      case 2:
        n2(l2[0], l2[1], c2, i2, o2);
        break;
      case 3:
        n2(l2[0], l2[1], l2[2], c2, i2, o2);
        break;
      default:
        l2.push(c2, i2, o2), n2.apply(this, l2);
    }
  }
  else {
    var h2 = je.keys(e9 || {});
    if (i2 = h2.length, s2 = new Array(i2), 0 === i2) r2(null, "");
    else for (var u2 = 0; u2 < h2.length; u2++) {
      var p3 = h2[u2];
      n2(p3, e9[p3], u2, i2, o2);
    }
  }
}, inOperator: je.inOperator, fromIterator: function(e9) {
  return "object" != typeof e9 || null === e9 || je.isArray(e9) ? e9 : Ir && Symbol.iterator in e9 ? Cr(e9) : e9;
} };
function vr(e9, t3) {
  return vr = Object.setPrototypeOf || function(e10, t4) {
    return e10.__proto__ = t4, e10;
  }, vr(e9, t3);
}
kr.Frame, kr.makeMacro, kr.makeKeywordArgs, kr.numArgs, kr.suppressValue, kr.ensureDefined, kr.memberLookup, kr.contextOrFrameLookup, kr.callWrap, kr.handleError, kr.isArray, kr.keys, kr.SafeString, kr.copySafeness, kr.markSafe, kr.asyncEach, kr.asyncAll, kr.inOperator, kr.fromIterator;
var Dr = je.TemplateError;
var Rr = kr.Frame;
var Mr = { "==": "==", "===": "===", "!=": "!=", "!==": "!==", "<": "<", ">": ">", "<=": "<=", ">=": ">=" };
var Pr = (function(e9) {
  var t3, n2;
  function r2() {
    return e9.apply(this, arguments) || this;
  }
  n2 = e9, (t3 = r2).prototype = Object.create(n2.prototype), t3.prototype.constructor = t3, vr(t3, n2);
  var i2 = r2.prototype;
  return i2.init = function(e10, t4) {
    this.templateName = e10, this.codebuf = [], this.lastId = 0, this.buffer = null, this.bufferStack = [], this._scopeClosers = "", this.inBlock = false, this.throwOnUndefined = t4;
  }, i2.fail = function(e10, t4, n3) {
    throw void 0 !== t4 && (t4 += 1), void 0 !== n3 && (n3 += 1), new Dr(e10, t4, n3);
  }, i2._pushBuffer = function() {
    var e10 = this._tmpid();
    return this.bufferStack.push(this.buffer), this.buffer = e10, this._emit("var " + this.buffer + ' = "";'), e10;
  }, i2._popBuffer = function() {
    this.buffer = this.bufferStack.pop();
  }, i2._emit = function(e10) {
    this.codebuf.push(e10);
  }, i2._emitLine = function(e10) {
    this._emit(e10 + "\n");
  }, i2._emitLines = function() {
    for (var e10 = this, t4 = arguments.length, n3 = new Array(t4), r3 = 0; r3 < t4; r3++) n3[r3] = arguments[r3];
    n3.forEach((function(t5) {
      return e10._emitLine(t5);
    }));
  }, i2._emitFuncBegin = function(e10, t4) {
    this.buffer = "output", this._scopeClosers = "", this._emitLine("function " + t4 + "(env, context, frame, runtime, cb) {"), this._emitLine("var lineno = " + e10.lineno + ";"), this._emitLine("var colno = " + e10.colno + ";"), this._emitLine("var " + this.buffer + ' = "";'), this._emitLine("try {");
  }, i2._emitFuncEnd = function(e10) {
    e10 || this._emitLine("cb(null, " + this.buffer + ");"), this._closeScopeLevels(), this._emitLine("} catch (e) {"), this._emitLine("  cb(runtime.handleError(e, lineno, colno));"), this._emitLine("}"), this._emitLine("}"), this.buffer = null;
  }, i2._addScopeLevel = function() {
    this._scopeClosers += "})";
  }, i2._closeScopeLevels = function() {
    this._emitLine(this._scopeClosers + ";"), this._scopeClosers = "";
  }, i2._withScopedSyntax = function(e10) {
    var t4 = this._scopeClosers;
    this._scopeClosers = "", e10.call(this), this._closeScopeLevels(), this._scopeClosers = t4;
  }, i2._makeCallback = function(e10) {
    var t4 = this._tmpid();
    return "function(" + t4 + (e10 ? "," + e10 : "") + ") {\nif(" + t4 + ") { cb(" + t4 + "); return; }";
  }, i2._tmpid = function() {
    return this.lastId++, "t_" + this.lastId;
  }, i2._templateName = function() {
    return null == this.templateName ? "undefined" : JSON.stringify(this.templateName);
  }, i2._compileChildren = function(e10, t4) {
    var n3 = this;
    e10.children.forEach((function(e11) {
      n3.compile(e11, t4);
    }));
  }, i2._compileAggregate = function(e10, t4, n3, r3) {
    var i3 = this;
    n3 && this._emit(n3), e10.children.forEach((function(e11, n4) {
      n4 > 0 && i3._emit(","), i3.compile(e11, t4);
    })), r3 && this._emit(r3);
  }, i2._compileExpression = function(e10, t4) {
    this.assertType(e10, hr.Literal, hr.Symbol, hr.Group, hr.Array, hr.Dict, hr.FunCall, hr.Caller, hr.Filter, hr.LookupVal, hr.Compare, hr.InlineIf, hr.In, hr.Is, hr.And, hr.Or, hr.Not, hr.Add, hr.Concat, hr.Sub, hr.Mul, hr.Div, hr.FloorDiv, hr.Mod, hr.Pow, hr.Neg, hr.Pos, hr.Compare, hr.NodeList), this.compile(e10, t4);
  }, i2.assertType = function(e10) {
    for (var t4 = arguments.length, n3 = new Array(t4 > 1 ? t4 - 1 : 0), r3 = 1; r3 < t4; r3++) n3[r3 - 1] = arguments[r3];
    n3.some((function(t5) {
      return e10 instanceof t5;
    })) || this.fail("assertType: invalid type: " + e10.typename, e10.lineno, e10.colno);
  }, i2.compileCallExtension = function(e10, t4, n3) {
    var r3 = this, i3 = e10.args, s2 = e10.contentArgs, a2 = "boolean" != typeof e10.autoescape || e10.autoescape;
    if (n3 || this._emit(this.buffer + " += runtime.suppressValue("), this._emit('env.getExtension("' + e10.extName + '")["' + e10.prop + '"]('), this._emit("context"), (i3 || s2) && this._emit(","), i3 && (i3 instanceof hr.NodeList || this.fail("compileCallExtension: arguments must be a NodeList, use `parser.parseSignature`"), i3.children.forEach((function(e11, n4) {
      r3._compileExpression(e11, t4), (n4 !== i3.children.length - 1 || s2.length) && r3._emit(",");
    }))), s2.length && s2.forEach((function(e11, n4) {
      if (n4 > 0 && r3._emit(","), e11) {
        r3._emitLine("function(cb) {"), r3._emitLine("if(!cb) { cb = function(err) { if(err) { throw err; }}}");
        var i4 = r3._pushBuffer();
        r3._withScopedSyntax((function() {
          r3.compile(e11, t4), r3._emitLine("cb(null, " + i4 + ");");
        })), r3._popBuffer(), r3._emitLine("return " + i4 + ";"), r3._emitLine("}");
      } else r3._emit("null");
    })), n3) {
      var o2 = this._tmpid();
      this._emitLine(", " + this._makeCallback(o2)), this._emitLine(this.buffer + " += runtime.suppressValue(" + o2 + ", " + a2 + " && env.opts.autoescape);"), this._addScopeLevel();
    } else this._emit(")"), this._emit(", " + a2 + " && env.opts.autoescape);\n");
  }, i2.compileCallExtensionAsync = function(e10, t4) {
    this.compileCallExtension(e10, t4, true);
  }, i2.compileNodeList = function(e10, t4) {
    this._compileChildren(e10, t4);
  }, i2.compileLiteral = function(e10) {
    if ("string" == typeof e10.value) {
      var t4 = e10.value.replace(/\\/g, "\\\\");
      t4 = (t4 = (t4 = (t4 = (t4 = t4.replace(/"/g, '\\"')).replace(/\n/g, "\\n")).replace(/\r/g, "\\r")).replace(/\t/g, "\\t")).replace(/\u2028/g, "\\u2028"), this._emit('"' + t4 + '"');
    } else null === e10.value ? this._emit("null") : this._emit(e10.value.toString());
  }, i2.compileSymbol = function(e10, t4) {
    var n3 = e10.value, r3 = t4.lookup(n3);
    r3 ? this._emit(r3) : this._emit('runtime.contextOrFrameLookup(context, frame, "' + n3 + '")');
  }, i2.compileGroup = function(e10, t4) {
    this._compileAggregate(e10, t4, "(", ")");
  }, i2.compileArray = function(e10, t4) {
    this._compileAggregate(e10, t4, "[", "]");
  }, i2.compileDict = function(e10, t4) {
    this._compileAggregate(e10, t4, "{", "}");
  }, i2.compilePair = function(e10, t4) {
    var n3 = e10.key, r3 = e10.value;
    n3 instanceof hr.Symbol ? n3 = new hr.Literal(n3.lineno, n3.colno, n3.value) : n3 instanceof hr.Literal && "string" == typeof n3.value || this.fail("compilePair: Dict keys must be strings or names", n3.lineno, n3.colno), this.compile(n3, t4), this._emit(": "), this._compileExpression(r3, t4);
  }, i2.compileInlineIf = function(e10, t4) {
    this._emit("("), this.compile(e10.cond, t4), this._emit("?"), this.compile(e10.body, t4), this._emit(":"), null !== e10.else_ ? this.compile(e10.else_, t4) : this._emit('""'), this._emit(")");
  }, i2.compileIn = function(e10, t4) {
    this._emit("runtime.inOperator("), this.compile(e10.left, t4), this._emit(","), this.compile(e10.right, t4), this._emit(")");
  }, i2.compileIs = function(e10, t4) {
    var n3 = e10.right.name ? e10.right.name.value : e10.right.value;
    this._emit('env.getTest("' + n3 + '").call(context, '), this.compile(e10.left, t4), e10.right.args && (this._emit(","), this.compile(e10.right.args, t4)), this._emit(") === true");
  }, i2._binOpEmitter = function(e10, t4, n3) {
    this.compile(e10.left, t4), this._emit(n3), this.compile(e10.right, t4);
  }, i2.compileOr = function(e10, t4) {
    return this._binOpEmitter(e10, t4, " || ");
  }, i2.compileAnd = function(e10, t4) {
    return this._binOpEmitter(e10, t4, " && ");
  }, i2.compileAdd = function(e10, t4) {
    return this._binOpEmitter(e10, t4, " + ");
  }, i2.compileConcat = function(e10, t4) {
    return this._binOpEmitter(e10, t4, ' + "" + ');
  }, i2.compileSub = function(e10, t4) {
    return this._binOpEmitter(e10, t4, " - ");
  }, i2.compileMul = function(e10, t4) {
    return this._binOpEmitter(e10, t4, " * ");
  }, i2.compileDiv = function(e10, t4) {
    return this._binOpEmitter(e10, t4, " / ");
  }, i2.compileMod = function(e10, t4) {
    return this._binOpEmitter(e10, t4, " % ");
  }, i2.compileNot = function(e10, t4) {
    this._emit("!"), this.compile(e10.target, t4);
  }, i2.compileFloorDiv = function(e10, t4) {
    this._emit("Math.floor("), this.compile(e10.left, t4), this._emit(" / "), this.compile(e10.right, t4), this._emit(")");
  }, i2.compilePow = function(e10, t4) {
    this._emit("Math.pow("), this.compile(e10.left, t4), this._emit(", "), this.compile(e10.right, t4), this._emit(")");
  }, i2.compileNeg = function(e10, t4) {
    this._emit("-"), this.compile(e10.target, t4);
  }, i2.compilePos = function(e10, t4) {
    this._emit("+"), this.compile(e10.target, t4);
  }, i2.compileCompare = function(e10, t4) {
    var n3 = this;
    this.compile(e10.expr, t4), e10.ops.forEach((function(e11) {
      n3._emit(" " + Mr[e11.type] + " "), n3.compile(e11.expr, t4);
    }));
  }, i2.compileLookupVal = function(e10, t4) {
    this._emit("runtime.memberLookup(("), this._compileExpression(e10.target, t4), this._emit("),"), this._compileExpression(e10.val, t4), this._emit(")");
  }, i2._getNodeName = function(e10) {
    switch (e10.typename) {
      case "Symbol":
        return e10.value;
      case "FunCall":
        return "the return value of (" + this._getNodeName(e10.name) + ")";
      case "LookupVal":
        return this._getNodeName(e10.target) + '["' + this._getNodeName(e10.val) + '"]';
      case "Literal":
        return e10.value.toString();
      default:
        return "--expression--";
    }
  }, i2.compileFunCall = function(e10, t4) {
    this._emit("(lineno = " + e10.lineno + ", colno = " + e10.colno + ", "), this._emit("runtime.callWrap("), this._compileExpression(e10.name, t4), this._emit(', "' + this._getNodeName(e10.name).replace(/"/g, '\\"') + '", context, '), this._compileAggregate(e10.args, t4, "[", "])"), this._emit(")");
  }, i2.compileFilter = function(e10, t4) {
    var n3 = e10.name;
    this.assertType(n3, hr.Symbol), this._emit('env.getFilter("' + n3.value + '").call(context, '), this._compileAggregate(e10.args, t4), this._emit(")");
  }, i2.compileFilterAsync = function(e10, t4) {
    var n3 = e10.name, r3 = e10.symbol.value;
    this.assertType(n3, hr.Symbol), t4.set(r3, r3), this._emit('env.getFilter("' + n3.value + '").call(context, '), this._compileAggregate(e10.args, t4), this._emitLine(", " + this._makeCallback(r3)), this._addScopeLevel();
  }, i2.compileKeywordArgs = function(e10, t4) {
    this._emit("runtime.makeKeywordArgs("), this.compileDict(e10, t4), this._emit(")");
  }, i2.compileSet = function(e10, t4) {
    var n3 = this, r3 = [];
    e10.targets.forEach((function(e11) {
      var i3 = e11.value, s2 = t4.lookup(i3);
      null == s2 && (s2 = n3._tmpid(), n3._emitLine("var " + s2 + ";")), r3.push(s2);
    })), e10.value ? (this._emit(r3.join(" = ") + " = "), this._compileExpression(e10.value, t4), this._emitLine(";")) : (this._emit(r3.join(" = ") + " = "), this.compile(e10.body, t4), this._emitLine(";")), e10.targets.forEach((function(e11, t5) {
      var i3 = r3[t5], s2 = e11.value;
      n3._emitLine('frame.set("' + s2 + '", ' + i3 + ", true);"), n3._emitLine("if(frame.topLevel) {"), n3._emitLine('context.setVariable("' + s2 + '", ' + i3 + ");"), n3._emitLine("}"), "_" !== s2.charAt(0) && (n3._emitLine("if(frame.topLevel) {"), n3._emitLine('context.addExport("' + s2 + '", ' + i3 + ");"), n3._emitLine("}"));
    }));
  }, i2.compileSwitch = function(e10, t4) {
    var n3 = this;
    this._emit("switch ("), this.compile(e10.expr, t4), this._emit(") {"), e10.cases.forEach((function(e11, r3) {
      n3._emit("case "), n3.compile(e11.cond, t4), n3._emit(": "), n3.compile(e11.body, t4), e11.body.children.length && n3._emitLine("break;");
    })), e10.default && (this._emit("default:"), this.compile(e10.default, t4)), this._emit("}");
  }, i2.compileIf = function(e10, t4, n3) {
    var r3 = this;
    this._emit("if("), this._compileExpression(e10.cond, t4), this._emitLine(") {"), this._withScopedSyntax((function() {
      r3.compile(e10.body, t4), n3 && r3._emit("cb()");
    })), e10.else_ ? (this._emitLine("}\nelse {"), this._withScopedSyntax((function() {
      r3.compile(e10.else_, t4), n3 && r3._emit("cb()");
    }))) : n3 && (this._emitLine("}\nelse {"), this._emit("cb()")), this._emitLine("}");
  }, i2.compileIfAsync = function(e10, t4) {
    this._emit("(function(cb) {"), this.compileIf(e10, t4, true), this._emit("})(" + this._makeCallback()), this._addScopeLevel();
  }, i2._emitLoopBindings = function(e10, t4, n3, r3) {
    var i3 = this;
    [{ name: "index", val: n3 + " + 1" }, { name: "index0", val: n3 }, { name: "revindex", val: r3 + " - " + n3 }, { name: "revindex0", val: r3 + " - " + n3 + " - 1" }, { name: "first", val: n3 + " === 0" }, { name: "last", val: n3 + " === " + r3 + " - 1" }, { name: "length", val: r3 }].forEach((function(e11) {
      i3._emitLine('frame.set("loop.' + e11.name + '", ' + e11.val + ");");
    }));
  }, i2.compileFor = function(e10, t4) {
    var n3 = this, r3 = this._tmpid(), i3 = this._tmpid(), s2 = this._tmpid();
    if (t4 = t4.push(), this._emitLine("frame = frame.push();"), this._emit("var " + s2 + " = "), this._compileExpression(e10.arr, t4), this._emitLine(";"), this._emit("if(" + s2 + ") {"), this._emitLine(s2 + " = runtime.fromIterator(" + s2 + ");"), e10.name instanceof hr.Array) {
      this._emitLine("var " + r3 + ";"), this._emitLine("if(runtime.isArray(" + s2 + ")) {"), this._emitLine("var " + i3 + " = " + s2 + ".length;"), this._emitLine("for(" + r3 + "=0; " + r3 + " < " + s2 + ".length; " + r3 + "++) {"), e10.name.children.forEach((function(i4, a3) {
        var o3 = n3._tmpid();
        n3._emitLine("var " + o3 + " = " + s2 + "[" + r3 + "][" + a3 + "];"), n3._emitLine('frame.set("' + i4 + '", ' + s2 + "[" + r3 + "][" + a3 + "]);"), t4.set(e10.name.children[a3].value, o3);
      })), this._emitLoopBindings(e10, s2, r3, i3), this._withScopedSyntax((function() {
        n3.compile(e10.body, t4);
      })), this._emitLine("}"), this._emitLine("} else {");
      var a2 = e10.name.children, o2 = a2[0], c2 = a2[1], l2 = this._tmpid(), h2 = this._tmpid();
      t4.set(o2.value, l2), t4.set(c2.value, h2), this._emitLine(r3 + " = -1;"), this._emitLine("var " + i3 + " = runtime.keys(" + s2 + ").length;"), this._emitLine("for(var " + l2 + " in " + s2 + ") {"), this._emitLine(r3 + "++;"), this._emitLine("var " + h2 + " = " + s2 + "[" + l2 + "];"), this._emitLine('frame.set("' + o2.value + '", ' + l2 + ");"), this._emitLine('frame.set("' + c2.value + '", ' + h2 + ");"), this._emitLoopBindings(e10, s2, r3, i3), this._withScopedSyntax((function() {
        n3.compile(e10.body, t4);
      })), this._emitLine("}"), this._emitLine("}");
    } else {
      var u2 = this._tmpid();
      t4.set(e10.name.value, u2), this._emitLine("var " + i3 + " = " + s2 + ".length;"), this._emitLine("for(var " + r3 + "=0; " + r3 + " < " + s2 + ".length; " + r3 + "++) {"), this._emitLine("var " + u2 + " = " + s2 + "[" + r3 + "];"), this._emitLine('frame.set("' + e10.name.value + '", ' + u2 + ");"), this._emitLoopBindings(e10, s2, r3, i3), this._withScopedSyntax((function() {
        n3.compile(e10.body, t4);
      })), this._emitLine("}");
    }
    this._emitLine("}"), e10.else_ && (this._emitLine("if (!" + i3 + ") {"), this.compile(e10.else_, t4), this._emitLine("}")), this._emitLine("frame = frame.pop();");
  }, i2._compileAsyncLoop = function(e10, t4, n3) {
    var r3 = this, i3 = this._tmpid(), s2 = this._tmpid(), a2 = this._tmpid(), o2 = n3 ? "asyncAll" : "asyncEach";
    if (t4 = t4.push(), this._emitLine("frame = frame.push();"), this._emit("var " + a2 + " = runtime.fromIterator("), this._compileExpression(e10.arr, t4), this._emitLine(");"), e10.name instanceof hr.Array) {
      var c2 = e10.name.children.length;
      this._emit("runtime." + o2 + "(" + a2 + ", " + c2 + ", function("), e10.name.children.forEach((function(e11) {
        r3._emit(e11.value + ",");
      })), this._emit(i3 + "," + s2 + ",next) {"), e10.name.children.forEach((function(e11) {
        var n4 = e11.value;
        t4.set(n4, n4), r3._emitLine('frame.set("' + n4 + '", ' + n4 + ");");
      }));
    } else {
      var l2 = e10.name.value;
      this._emitLine("runtime." + o2 + "(" + a2 + ", 1, function(" + l2 + ", " + i3 + ", " + s2 + ",next) {"), this._emitLine('frame.set("' + l2 + '", ' + l2 + ");"), t4.set(l2, l2);
    }
    this._emitLoopBindings(e10, a2, i3, s2), this._withScopedSyntax((function() {
      var s3;
      n3 && (s3 = r3._pushBuffer()), r3.compile(e10.body, t4), r3._emitLine("next(" + i3 + (s3 ? "," + s3 : "") + ");"), n3 && r3._popBuffer();
    }));
    var h2 = this._tmpid();
    this._emitLine("}, " + this._makeCallback(h2)), this._addScopeLevel(), n3 && this._emitLine(this.buffer + " += " + h2 + ";"), e10.else_ && (this._emitLine("if (!" + a2 + ".length) {"), this.compile(e10.else_, t4), this._emitLine("}")), this._emitLine("frame = frame.pop();");
  }, i2.compileAsyncEach = function(e10, t4) {
    this._compileAsyncLoop(e10, t4);
  }, i2.compileAsyncAll = function(e10, t4) {
    this._compileAsyncLoop(e10, t4, true);
  }, i2._compileMacro = function(e10, t4) {
    var n3 = this, r3 = [], i3 = null, s2 = "macro_" + this._tmpid(), a2 = void 0 !== t4;
    e10.args.children.forEach((function(t5, s3) {
      s3 === e10.args.children.length - 1 && t5 instanceof hr.Dict ? i3 = t5 : (n3.assertType(t5, hr.Symbol), r3.push(t5));
    }));
    var o2, c2 = [].concat(r3.map((function(e11) {
      return "l_" + e11.value;
    })), ["kwargs"]), l2 = r3.map((function(e11) {
      return '"' + e11.value + '"';
    })), h2 = (i3 && i3.children || []).map((function(e11) {
      return '"' + e11.key.value + '"';
    }));
    o2 = a2 ? t4.push(true) : new Rr(), this._emitLines("var " + s2 + " = runtime.makeMacro(", "[" + l2.join(", ") + "], ", "[" + h2.join(", ") + "], ", "function (" + c2.join(", ") + ") {", "var callerFrame = frame;", "frame = " + (a2 ? "frame.push(true);" : "new runtime.Frame();"), "kwargs = kwargs || {};", 'if (Object.prototype.hasOwnProperty.call(kwargs, "caller")) {', 'frame.set("caller", kwargs.caller); }'), r3.forEach((function(e11) {
      n3._emitLine('frame.set("' + e11.value + '", l_' + e11.value + ");"), o2.set(e11.value, "l_" + e11.value);
    })), i3 && i3.children.forEach((function(e11) {
      var t5 = e11.key.value;
      n3._emit('frame.set("' + t5 + '", '), n3._emit('Object.prototype.hasOwnProperty.call(kwargs, "' + t5 + '")'), n3._emit(' ? kwargs["' + t5 + '"] : '), n3._compileExpression(e11.value, o2), n3._emit(");");
    }));
    var u2 = this._pushBuffer();
    return this._withScopedSyntax((function() {
      n3.compile(e10.body, o2);
    })), this._emitLine("frame = " + (a2 ? "frame.pop();" : "callerFrame;")), this._emitLine("return new runtime.SafeString(" + u2 + ");"), this._emitLine("});"), this._popBuffer(), s2;
  }, i2.compileMacro = function(e10, t4) {
    var n3 = this._compileMacro(e10), r3 = e10.name.value;
    t4.set(r3, n3), t4.parent ? this._emitLine('frame.set("' + r3 + '", ' + n3 + ");") : ("_" !== e10.name.value.charAt(0) && this._emitLine('context.addExport("' + r3 + '");'), this._emitLine('context.setVariable("' + r3 + '", ' + n3 + ");"));
  }, i2.compileCaller = function(e10, t4) {
    this._emit("(function (){");
    var n3 = this._compileMacro(e10, t4);
    this._emit("return " + n3 + ";})()");
  }, i2._compileGetTemplate = function(e10, t4, n3, r3) {
    var i3 = this._tmpid(), s2 = this._templateName(), a2 = this._makeCallback(i3), o2 = n3 ? "true" : "false", c2 = r3 ? "true" : "false";
    return this._emit("env.getTemplate("), this._compileExpression(e10.template, t4), this._emitLine(", " + o2 + ", " + s2 + ", " + c2 + ", " + a2), i3;
  }, i2.compileImport = function(e10, t4) {
    var n3 = e10.target.value, r3 = this._compileGetTemplate(e10, t4, false, false);
    this._addScopeLevel(), this._emitLine(r3 + ".getExported(" + (e10.withContext ? "context.getVariables(), frame, " : "") + this._makeCallback(r3)), this._addScopeLevel(), t4.set(n3, r3), t4.parent ? this._emitLine('frame.set("' + n3 + '", ' + r3 + ");") : this._emitLine('context.setVariable("' + n3 + '", ' + r3 + ");");
  }, i2.compileFromImport = function(e10, t4) {
    var n3 = this, r3 = this._compileGetTemplate(e10, t4, false, false);
    this._addScopeLevel(), this._emitLine(r3 + ".getExported(" + (e10.withContext ? "context.getVariables(), frame, " : "") + this._makeCallback(r3)), this._addScopeLevel(), e10.names.children.forEach((function(e11) {
      var i3, s2, a2 = n3._tmpid();
      e11 instanceof hr.Pair ? (i3 = e11.key.value, s2 = e11.value.value) : s2 = i3 = e11.value, n3._emitLine("if(Object.prototype.hasOwnProperty.call(" + r3 + ', "' + i3 + '")) {'), n3._emitLine("var " + a2 + " = " + r3 + "." + i3 + ";"), n3._emitLine("} else {"), n3._emitLine(`cb(new Error("cannot import '` + i3 + `'")); return;`), n3._emitLine("}"), t4.set(s2, a2), t4.parent ? n3._emitLine('frame.set("' + s2 + '", ' + a2 + ");") : n3._emitLine('context.setVariable("' + s2 + '", ' + a2 + ");");
    }));
  }, i2.compileBlock = function(e10) {
    var t4 = this._tmpid();
    this.inBlock || this._emit('(parentTemplate ? function(e, c, f, r, cb) { cb(""); } : '), this._emit('context.getBlock("' + e10.name.value + '")'), this.inBlock || this._emit(")"), this._emitLine("(env, context, frame, runtime, " + this._makeCallback(t4)), this._emitLine(this.buffer + " += " + t4 + ";"), this._addScopeLevel();
  }, i2.compileSuper = function(e10, t4) {
    var n3 = e10.blockName.value, r3 = e10.symbol.value, i3 = this._makeCallback(r3);
    this._emitLine('context.getSuper(env, "' + n3 + '", b_' + n3 + ", frame, runtime, " + i3), this._emitLine(r3 + " = runtime.markSafe(" + r3 + ");"), this._addScopeLevel(), t4.set(r3, r3);
  }, i2.compileExtends = function(e10, t4) {
    var n3 = this._tmpid(), r3 = this._compileGetTemplate(e10, t4, true, false);
    this._emitLine("parentTemplate = " + r3), this._emitLine("for(var " + n3 + " in parentTemplate.blocks) {"), this._emitLine("context.addBlock(" + n3 + ", parentTemplate.blocks[" + n3 + "]);"), this._emitLine("}"), this._addScopeLevel();
  }, i2.compileInclude = function(e10, t4) {
    this._emitLine("var tasks = [];"), this._emitLine("tasks.push("), this._emitLine("function(callback) {");
    var n3 = this._compileGetTemplate(e10, t4, false, e10.ignoreMissing);
    this._emitLine("callback(null," + n3 + ");});"), this._emitLine("});");
    var r3 = this._tmpid();
    this._emitLine("tasks.push("), this._emitLine("function(template, callback){"), this._emitLine("template.render(context.getVariables(), frame, " + this._makeCallback(r3)), this._emitLine("callback(null," + r3 + ");});"), this._emitLine("});"), this._emitLine("tasks.push("), this._emitLine("function(result, callback){"), this._emitLine(this.buffer + " += result;"), this._emitLine("callback(null);"), this._emitLine("});"), this._emitLine("env.waterfall(tasks, function(){"), this._addScopeLevel();
  }, i2.compileTemplateData = function(e10, t4) {
    this.compileLiteral(e10, t4);
  }, i2.compileCapture = function(e10, t4) {
    var n3 = this, r3 = this.buffer;
    this.buffer = "output", this._emitLine("(function() {"), this._emitLine('var output = "";'), this._withScopedSyntax((function() {
      n3.compile(e10.body, t4);
    })), this._emitLine("return output;"), this._emitLine("})()"), this.buffer = r3;
  }, i2.compileOutput = function(e10, t4) {
    var n3 = this;
    e10.children.forEach((function(r3) {
      r3 instanceof hr.TemplateData ? r3.value && (n3._emit(n3.buffer + " += "), n3.compileLiteral(r3, t4), n3._emitLine(";")) : (n3._emit(n3.buffer + " += runtime.suppressValue("), n3.throwOnUndefined && n3._emit("runtime.ensureDefined("), n3.compile(r3, t4), n3.throwOnUndefined && n3._emit("," + e10.lineno + "," + e10.colno + ")"), n3._emit(", env.opts.autoescape);\n"));
    }));
  }, i2.compileRoot = function(e10, t4) {
    var n3 = this;
    t4 && this.fail("compileRoot: root node can't have frame"), t4 = new Rr(), this._emitFuncBegin(e10, "root"), this._emitLine("var parentTemplate = null;"), this._compileChildren(e10, t4), this._emitLine("if(parentTemplate) {"), this._emitLine("parentTemplate.rootRenderFunc(env, context, frame, runtime, cb);"), this._emitLine("} else {"), this._emitLine("cb(null, " + this.buffer + ");"), this._emitLine("}"), this._emitFuncEnd(true), this.inBlock = true;
    var r3 = [], i3 = e10.findAll(hr.Block);
    i3.forEach((function(e11, t5) {
      var i4 = e11.name.value;
      if (-1 !== r3.indexOf(i4)) throw new Error('Block "' + i4 + '" defined more than once.');
      r3.push(i4), n3._emitFuncBegin(e11, "b_" + i4);
      var s2 = new Rr();
      n3._emitLine("var frame = frame.push(true);"), n3.compile(e11.body, s2), n3._emitFuncEnd();
    })), this._emitLine("return {"), i3.forEach((function(e11, t5) {
      var r4 = "b_" + e11.name.value;
      n3._emitLine(r4 + ": " + r4 + ",");
    })), this._emitLine("root: root\n};");
  }, i2.compile = function(e10, t4) {
    var n3 = this["compile" + e10.typename];
    n3 ? n3.call(this, e10, t4) : this.fail("compile: Cannot compile node: " + e10.typename, e10.lineno, e10.colno);
  }, i2.getCode = function() {
    return this.codebuf.join("");
  }, r2;
})(en.Obj);
var xr = { compile: function(e9, t3, n2, r2, i2) {
  void 0 === i2 && (i2 = {});
  var s2 = new Pr(r2, i2.throwOnUndefined), a2 = (n2 || []).map((function(e10) {
    return e10.preprocess;
  })).filter((function(e10) {
    return !!e10;
  })).reduce((function(e10, t4) {
    return t4(e10);
  }), e9);
  return s2.compile(Nr.transform(fr.parse(a2, n2, i2), t3, r2)), s2.getCode();
}, Compiler: Pr };
var wr = Ke((function(e9) {
  var t3 = e9.exports = {};
  function n2(e10, t4) {
    return null == e10 || false === e10 ? t4 : e10;
  }
  function r2(e10) {
    return e10 != e10;
  }
  function i2(e10) {
    var t4 = (e10 = n2(e10, "")).toLowerCase();
    return kr.copySafeness(e10, t4.charAt(0).toUpperCase() + t4.slice(1));
  }
  function s2(e10) {
    if (je.isString(e10)) return e10.split("");
    if (je.isObject(e10)) return je._entries(e10 || {}).map((function(e11) {
      return { key: e11[0], value: e11[1] };
    }));
    if (je.isArray(e10)) return e10;
    throw new je.TemplateError("list filter: type not iterable");
  }
  function a2(e10) {
    return function(t4, n3, r3) {
      void 0 === n3 && (n3 = "truthy");
      var i3 = this, s3 = i3.env.getTest(n3);
      return je.toArray(t4).filter((function(t5) {
        return s3.call(i3, t5, r3) === e10;
      }));
    };
  }
  function o2(e10) {
    return kr.copySafeness(e10, e10.replace(/^\s*|\s*$/g, ""));
  }
  t3.abs = Math.abs, t3.batch = function(e10, t4, n3) {
    var r3, i3 = [], s3 = [];
    for (r3 = 0; r3 < e10.length; r3++) r3 % t4 == 0 && s3.length && (i3.push(s3), s3 = []), s3.push(e10[r3]);
    if (s3.length) {
      if (n3) for (r3 = s3.length; r3 < t4; r3++) s3.push(n3);
      i3.push(s3);
    }
    return i3;
  }, t3.capitalize = i2, t3.center = function(e10, t4) {
    if (t4 = t4 || 80, (e10 = n2(e10, "")).length >= t4) return e10;
    var r3 = t4 - e10.length, i3 = je.repeat(" ", r3 / 2 - r3 % 2), s3 = je.repeat(" ", r3 / 2);
    return kr.copySafeness(e10, i3 + e10 + s3);
  }, t3.default = function(e10, t4, n3) {
    return n3 ? e10 || t4 : void 0 !== e10 ? e10 : t4;
  }, t3.dictsort = function(e10, t4, n3) {
    if (!je.isObject(e10)) throw new je.TemplateError("dictsort filter: val must be an object");
    var r3, i3 = [];
    for (var s3 in e10) i3.push([s3, e10[s3]]);
    if (void 0 === n3 || "key" === n3) r3 = 0;
    else {
      if ("value" !== n3) throw new je.TemplateError("dictsort filter: You can only sort by either key or value");
      r3 = 1;
    }
    return i3.sort((function(e11, n4) {
      var i4 = e11[r3], s4 = n4[r3];
      return t4 || (je.isString(i4) && (i4 = i4.toUpperCase()), je.isString(s4) && (s4 = s4.toUpperCase())), i4 > s4 ? 1 : i4 === s4 ? 0 : -1;
    })), i3;
  }, t3.dump = function(e10, t4) {
    return JSON.stringify(e10, null, t4);
  }, t3.escape = function(e10) {
    return e10 instanceof kr.SafeString ? e10 : (e10 = null == e10 ? "" : e10, kr.markSafe(je.escape(e10.toString())));
  }, t3.safe = function(e10) {
    return e10 instanceof kr.SafeString ? e10 : (e10 = null == e10 ? "" : e10, kr.markSafe(e10.toString()));
  }, t3.first = function(e10) {
    return e10[0];
  }, t3.forceescape = function(e10) {
    return e10 = null == e10 ? "" : e10, kr.markSafe(je.escape(e10.toString()));
  }, t3.groupby = function(e10, t4) {
    return je.groupBy(e10, t4, this.env.opts.throwOnUndefined);
  }, t3.indent = function(e10, t4, r3) {
    if ("" === (e10 = n2(e10, ""))) return "";
    t4 = t4 || 4;
    var i3 = e10.split("\n"), s3 = je.repeat(" ", t4), a3 = i3.map((function(e11, t5) {
      return 0 !== t5 || r3 ? "" + s3 + e11 : e11;
    })).join("\n");
    return kr.copySafeness(e10, a3);
  }, t3.join = function(e10, t4, n3) {
    return t4 = t4 || "", n3 && (e10 = je.map(e10, (function(e11) {
      return e11[n3];
    }))), e10.join(t4);
  }, t3.last = function(e10) {
    return e10[e10.length - 1];
  }, t3.length = function(e10) {
    var t4 = n2(e10, "");
    return void 0 !== t4 ? "function" == typeof Map && t4 instanceof Map || "function" == typeof Set && t4 instanceof Set ? t4.size : !je.isObject(t4) || t4 instanceof kr.SafeString ? t4.length : je.keys(t4).length : 0;
  }, t3.list = s2, t3.lower = function(e10) {
    return (e10 = n2(e10, "")).toLowerCase();
  }, t3.nl2br = function(e10) {
    return null == e10 ? "" : kr.copySafeness(e10, e10.replace(/\r\n|\n/g, "<br />\n"));
  }, t3.random = function(e10) {
    return e10[Math.floor(Math.random() * e10.length)];
  }, t3.reject = a2(false), t3.rejectattr = function(e10, t4) {
    return e10.filter((function(e11) {
      return !e11[t4];
    }));
  }, t3.select = a2(true), t3.selectattr = function(e10, t4) {
    return e10.filter((function(e11) {
      return !!e11[t4];
    }));
  }, t3.replace = function(e10, t4, n3, r3) {
    var i3 = e10;
    if (t4 instanceof RegExp) return e10.replace(t4, n3);
    void 0 === r3 && (r3 = -1);
    var s3 = "";
    if ("number" == typeof t4) t4 = "" + t4;
    else if ("string" != typeof t4) return e10;
    if ("number" == typeof e10 && (e10 = "" + e10), "string" != typeof e10 && !(e10 instanceof kr.SafeString)) return e10;
    if ("" === t4) return s3 = n3 + e10.split("").join(n3) + n3, kr.copySafeness(e10, s3);
    var a3 = e10.indexOf(t4);
    if (0 === r3 || -1 === a3) return e10;
    for (var o3 = 0, c3 = 0; a3 > -1 && (-1 === r3 || c3 < r3); ) s3 += e10.substring(o3, a3) + n3, o3 = a3 + t4.length, c3++, a3 = e10.indexOf(t4, o3);
    return o3 < e10.length && (s3 += e10.substring(o3)), kr.copySafeness(i3, s3);
  }, t3.reverse = function(e10) {
    var t4;
    return (t4 = je.isString(e10) ? s2(e10) : je.map(e10, (function(e11) {
      return e11;
    }))).reverse(), je.isString(e10) ? kr.copySafeness(e10, t4.join("")) : t4;
  }, t3.round = function(e10, t4, n3) {
    t4 = t4 || 0;
    var r3 = Math.pow(10, t4);
    return ("ceil" === n3 ? Math.ceil : "floor" === n3 ? Math.floor : Math.round)(e10 * r3) / r3;
  }, t3.slice = function(e10, t4, n3) {
    for (var r3 = Math.floor(e10.length / t4), i3 = e10.length % t4, s3 = [], a3 = 0, o3 = 0; o3 < t4; o3++) {
      var c3 = a3 + o3 * r3;
      o3 < i3 && a3++;
      var l3 = a3 + (o3 + 1) * r3, h3 = e10.slice(c3, l3);
      n3 && o3 >= i3 && h3.push(n3), s3.push(h3);
    }
    return s3;
  }, t3.sum = function(e10, t4, n3) {
    return void 0 === n3 && (n3 = 0), t4 && (e10 = je.map(e10, (function(e11) {
      return e11[t4];
    }))), n3 + e10.reduce((function(e11, t5) {
      return e11 + t5;
    }), 0);
  }, t3.sort = kr.makeMacro(["value", "reverse", "case_sensitive", "attribute"], [], (function(e10, t4, n3, r3) {
    var i3 = this, s3 = je.map(e10, (function(e11) {
      return e11;
    })), a3 = je.getAttrGetter(r3);
    return s3.sort((function(e11, s4) {
      var o3 = r3 ? a3(e11) : e11, c3 = r3 ? a3(s4) : s4;
      if (i3.env.opts.throwOnUndefined && r3 && (void 0 === o3 || void 0 === c3)) throw new TypeError('sort: attribute "' + r3 + '" resolved to undefined');
      return !n3 && je.isString(o3) && je.isString(c3) && (o3 = o3.toLowerCase(), c3 = c3.toLowerCase()), o3 < c3 ? t4 ? 1 : -1 : o3 > c3 ? t4 ? -1 : 1 : 0;
    })), s3;
  })), t3.string = function(e10) {
    return kr.copySafeness(e10, e10);
  }, t3.striptags = function(e10, t4) {
    var r3 = o2((e10 = n2(e10, "")).replace(/<\/?([a-z][a-z0-9]*)\b[^>]*>|<!--[\s\S]*?-->/gi, "")), i3 = "";
    return i3 = t4 ? r3.replace(/^ +| +$/gm, "").replace(/ +/g, " ").replace(/(\r\n)/g, "\n").replace(/\n\n\n+/g, "\n\n") : r3.replace(/\s+/gi, " "), kr.copySafeness(e10, i3);
  }, t3.title = function(e10) {
    var t4 = (e10 = n2(e10, "")).split(" ").map((function(e11) {
      return i2(e11);
    }));
    return kr.copySafeness(e10, t4.join(" "));
  }, t3.trim = o2, t3.truncate = function(e10, t4, r3, i3) {
    var s3 = e10;
    if (t4 = t4 || 255, (e10 = n2(e10, "")).length <= t4) return e10;
    if (r3) e10 = e10.substring(0, t4);
    else {
      var a3 = e10.lastIndexOf(" ", t4);
      -1 === a3 && (a3 = t4), e10 = e10.substring(0, a3);
    }
    return e10 += null != i3 ? i3 : "...", kr.copySafeness(s3, e10);
  }, t3.upper = function(e10) {
    return (e10 = n2(e10, "")).toUpperCase();
  }, t3.urlencode = function(e10) {
    var t4 = encodeURIComponent;
    return je.isString(e10) ? t4(e10) : (je.isArray(e10) ? e10 : je._entries(e10)).map((function(e11) {
      var n3 = e11[0], r3 = e11[1];
      return t4(n3) + "=" + t4(r3);
    })).join("&");
  };
  var c2 = /^(?:\(|<|&lt;)?(.*?)(?:\.|,|\)|\n|&gt;)?$/, l2 = /^[\w.!#$%&'*+\-\/=?\^`{|}~]+@[a-z\d\-]+(\.[a-z\d\-]+)+$/i, h2 = /^https?:\/\/.*$/, u2 = /^www\./, p3 = /\.(?:org|net|com)(?:\:|\/|$)/;
  t3.urlize = function(e10, t4, n3) {
    r2(t4) && (t4 = 1 / 0);
    var i3 = true === n3 ? ' rel="nofollow"' : "";
    return e10.split(/(\s+)/).filter((function(e11) {
      return e11 && e11.length;
    })).map((function(e11) {
      var n4 = e11.match(c2), r3 = n4 ? n4[1] : e11, s3 = r3.substr(0, t4);
      return h2.test(r3) ? '<a href="' + r3 + '"' + i3 + ">" + s3 + "</a>" : u2.test(r3) ? '<a href="http://' + r3 + '"' + i3 + ">" + s3 + "</a>" : l2.test(r3) ? '<a href="mailto:' + r3 + '">' + r3 + "</a>" : p3.test(r3) ? '<a href="http://' + r3 + '"' + i3 + ">" + s3 + "</a>" : e11;
    })).join("");
  }, t3.wordcount = function(e10) {
    var t4 = (e10 = n2(e10, "")) ? e10.match(/\w+/g) : null;
    return t4 ? t4.length : null;
  }, t3.float = function(e10, t4) {
    var n3 = parseFloat(e10);
    return r2(n3) ? t4 : n3;
  };
  var f2 = kr.makeMacro(["value", "default", "base"], [], (function(e10, t4, n3) {
    void 0 === n3 && (n3 = 10);
    var i3 = parseInt(e10, n3);
    return r2(i3) ? t4 : i3;
  }));
  t3.int = f2, t3.d = t3.default, t3.e = t3.escape;
}));
var Br = {};
function Fr(e9, t3) {
  for (var n2 = 0, r2 = e9.length - 1; r2 >= 0; r2--) {
    var i2 = e9[r2];
    "." === i2 ? e9.splice(r2, 1) : ".." === i2 ? (e9.splice(r2, 1), n2++) : n2 && (e9.splice(r2, 1), n2--);
  }
  if (t3) for (; n2--; n2) e9.unshift("..");
  return e9;
}
var Ur = /^(\/?|)([\s\S]*?)((?:\.{1,2}|[^\/]+?|)(\.[^.\/]*|))(?:[\/]*)$/;
var Hr = function(e9) {
  return Ur.exec(e9).slice(1);
};
function Gr() {
  for (var e9 = "", t3 = false, n2 = arguments.length - 1; n2 >= -1 && !t3; n2--) {
    var r2 = n2 >= 0 ? arguments[n2] : "/";
    if ("string" != typeof r2) throw new TypeError("Arguments to path.resolve must be strings");
    r2 && (e9 = r2 + "/" + e9, t3 = "/" === r2.charAt(0));
  }
  return (t3 ? "/" : "") + (e9 = Fr(jr(e9.split("/"), (function(e10) {
    return !!e10;
  })), !t3).join("/")) || ".";
}
function Yr(e9) {
  var t3 = qr(e9), n2 = "/" === Vr(e9, -1);
  return (e9 = Fr(jr(e9.split("/"), (function(e10) {
    return !!e10;
  })), !t3).join("/")) || t3 || (e9 = "."), e9 && n2 && (e9 += "/"), (t3 ? "/" : "") + e9;
}
function qr(e9) {
  return "/" === e9.charAt(0);
}
var Kr = { extname: function(e9) {
  return Hr(e9)[3];
}, basename: function(e9, t3) {
  var n2 = Hr(e9)[2];
  return t3 && n2.substr(-1 * t3.length) === t3 && (n2 = n2.substr(0, n2.length - t3.length)), n2;
}, dirname: function(e9) {
  var t3 = Hr(e9), n2 = t3[0], r2 = t3[1];
  return n2 || r2 ? (r2 && (r2 = r2.substr(0, r2.length - 1)), n2 + r2) : ".";
}, sep: "/", delimiter: ":", relative: function(e9, t3) {
  function n2(e10) {
    for (var t4 = 0; t4 < e10.length && "" === e10[t4]; t4++) ;
    for (var n3 = e10.length - 1; n3 >= 0 && "" === e10[n3]; n3--) ;
    return t4 > n3 ? [] : e10.slice(t4, n3 - t4 + 1);
  }
  e9 = Gr(e9).substr(1), t3 = Gr(t3).substr(1);
  for (var r2 = n2(e9.split("/")), i2 = n2(t3.split("/")), s2 = Math.min(r2.length, i2.length), a2 = s2, o2 = 0; o2 < s2; o2++) if (r2[o2] !== i2[o2]) {
    a2 = o2;
    break;
  }
  var c2 = [];
  for (o2 = a2; o2 < r2.length; o2++) c2.push("..");
  return (c2 = c2.concat(i2.slice(a2))).join("/");
}, join: function() {
  var e9 = Array.prototype.slice.call(arguments, 0);
  return Yr(jr(e9, (function(e10, t3) {
    if ("string" != typeof e10) throw new TypeError("Arguments to path.join must be strings");
    return e10;
  })).join("/"));
}, isAbsolute: qr, normalize: Yr, resolve: Gr };
function jr(e9, t3) {
  if (e9.filter) return e9.filter(t3);
  for (var n2 = [], r2 = 0; r2 < e9.length; r2++) t3(e9[r2], r2, e9) && n2.push(e9[r2]);
  return n2;
}
var Vr = "b" === "ab".substr(-1) ? function(e9, t3, n2) {
  return e9.substr(t3, n2);
} : function(e9, t3, n2) {
  return t3 < 0 && (t3 = e9.length + t3), e9.substr(t3, n2);
};
function Wr(e9, t3) {
  return Wr = Object.setPrototypeOf || function(e10, t4) {
    return e10.__proto__ = t4, e10;
  }, Wr(e9, t3);
}
var Qr = (function(e9) {
  var t3, n2;
  function r2() {
    return e9.apply(this, arguments) || this;
  }
  n2 = e9, (t3 = r2).prototype = Object.create(n2.prototype), t3.prototype.constructor = t3, Wr(t3, n2);
  var i2 = r2.prototype;
  return i2.resolve = function(e10, t4) {
    return Kr.resolve(Kr.dirname(e10), t4);
  }, i2.isRelative = function(e10) {
    return 0 === e10.indexOf("./") || 0 === e10.indexOf("../");
  }, r2;
})(en.EmitterObj);
function Xr(e9, t3) {
  return Xr = Object.setPrototypeOf || function(e10, t4) {
    return e10.__proto__ = t4, e10;
  }, Xr(e9, t3);
}
var $r = (function(e9) {
  var t3, n2;
  function r2(t4) {
    var n3;
    return (n3 = e9.call(this) || this).precompiled = t4 || {}, n3;
  }
  return n2 = e9, (t3 = r2).prototype = Object.create(n2.prototype), t3.prototype.constructor = t3, Xr(t3, n2), r2.prototype.getSource = function(e10) {
    return this.precompiled[e10] ? { src: { type: "code", obj: this.precompiled[e10] }, path: e10 } : null;
  }, r2;
})(Qr);
function zr(e9, t3) {
  e9.prototype = Object.create(t3.prototype), e9.prototype.constructor = e9, Jr(e9, t3);
}
function Jr(e9, t3) {
  return Jr = Object.setPrototypeOf || function(e10, t4) {
    return e10.__proto__ = t4, e10;
  }, Jr(e9, t3);
}
var Zr = { PrecompiledLoader: $r }.PrecompiledLoader;
var ei = (function(e9) {
  function t3(t4, n2) {
    var r2;
    return n2 = n2 || {}, (r2 = e9.call(this) || this).pathsToNames = {}, r2.noCache = !!n2.noCache, t4 ? (t4 = Array.isArray(t4) ? t4 : [t4], r2.searchPaths = t4.map(Kr.normalize)) : r2.searchPaths = ["."], r2;
  }
  return zr(t3, e9), t3.prototype.getSource = function(e10) {
    for (var t4 = null, n2 = this.searchPaths, r2 = 0; r2 < n2.length; r2++) {
      var i2 = Kr.resolve(n2[r2]), s2 = Kr.resolve(n2[r2], e10);
      if (0 === s2.indexOf(i2) && Br.existsSync(s2)) {
        t4 = s2;
        break;
      }
    }
    if (!t4) return null;
    this.pathsToNames[t4] = e10;
    var a2 = { src: Br.readFileSync(t4, "utf-8"), path: t4, noCache: this.noCache };
    return this.emit("load", e10, a2), a2;
  }, t3;
})(Qr);
var ti = { FileSystemLoader: ei, PrecompiledLoader: Zr, NodeResolveLoader: (function(e9) {
  function t3(t4) {
    var n2;
    return t4 = t4 || {}, (n2 = e9.call(this) || this).pathsToNames = {}, n2.noCache = !!t4.noCache, n2;
  }
  return zr(t3, e9), t3.prototype.getSource = function(e10) {
    if (/^\.?\.?(\/|\\)/.test(e10)) return null;
    if (/^[A-Z]:/.test(e10)) return null;
    var t4;
    try {
      t4 = Ye.resolve(e10);
    } catch (e11) {
      return null;
    }
    this.pathsToNames[t4] = e10;
    var n2 = { src: Br.readFileSync(t4, "utf-8"), path: t4, noCache: this.noCache };
    return this.emit("load", e10, n2), n2;
  }, t3;
})(Qr) };
var ni = Ke((function(e9, t3) {
  var n2 = kr.SafeString;
  t3.callable = function(e10) {
    return "function" == typeof e10;
  }, t3.defined = function(e10) {
    return void 0 !== e10;
  }, t3.divisibleby = function(e10, t4) {
    return e10 % t4 == 0;
  }, t3.escaped = function(e10) {
    return e10 instanceof n2;
  }, t3.equalto = function(e10, t4) {
    return e10 === t4;
  }, t3.eq = t3.equalto, t3.sameas = t3.equalto, t3.even = function(e10) {
    return e10 % 2 == 0;
  }, t3.falsy = function(e10) {
    return !e10;
  }, t3.ge = function(e10, t4) {
    return e10 >= t4;
  }, t3.greaterthan = function(e10, t4) {
    return e10 > t4;
  }, t3.gt = t3.greaterthan, t3.le = function(e10, t4) {
    return e10 <= t4;
  }, t3.lessthan = function(e10, t4) {
    return e10 < t4;
  }, t3.lt = t3.lessthan, t3.lower = function(e10) {
    return e10.toLowerCase() === e10;
  }, t3.ne = function(e10, t4) {
    return e10 !== t4;
  }, t3.null = function(e10) {
    return null === e10;
  }, t3.number = function(e10) {
    return "number" == typeof e10;
  }, t3.odd = function(e10) {
    return e10 % 2 == 1;
  }, t3.string = function(e10) {
    return "string" == typeof e10;
  }, t3.truthy = function(e10) {
    return !!e10;
  }, t3.undefined = function(e10) {
    return void 0 === e10;
  }, t3.upper = function(e10) {
    return e10.toUpperCase() === e10;
  }, t3.iterable = function(e10) {
    return "undefined" != typeof Symbol ? !!e10[Symbol.iterator] : Array.isArray(e10) || "string" == typeof e10;
  }, t3.mapping = function(e10) {
    var t4 = null != e10 && "object" == typeof e10 && !Array.isArray(e10);
    return Set ? t4 && !(e10 instanceof Set) : t4;
  };
}));
function ri(e9) {
  var t3 = -1;
  return { current: null, reset: function() {
    t3 = -1, this.current = null;
  }, next: function() {
    return ++t3 >= e9.length && (t3 = 0), this.current = e9[t3], this.current;
  } };
}
ni.callable, ni.defined, ni.divisibleby, ni.escaped, ni.equalto, ni.eq, ni.sameas, ni.even, ni.falsy, ni.ge, ni.greaterthan, ni.gt, ni.le, ni.lessthan, ni.lt, ni.lower, ni.ne, ni.number, ni.odd, ni.string, ni.truthy, ni.undefined, ni.upper, ni.iterable, ni.mapping;
var ii = function() {
  return { range: function(e9, t3, n2) {
    void 0 === t3 ? (t3 = e9, e9 = 0, n2 = 1) : n2 || (n2 = 1);
    var r2 = [];
    if (n2 > 0) for (var i2 = e9; i2 < t3; i2 += n2) r2.push(i2);
    else for (var s2 = e9; s2 > t3; s2 += n2) r2.push(s2);
    return r2;
  }, cycler: function() {
    return ri(Array.prototype.slice.call(arguments));
  }, joiner: function(e9) {
    return (function(e10) {
      e10 = e10 || ",";
      var t3 = true;
      return function() {
        var n2 = t3 ? "" : e10;
        return t3 = false, n2;
      };
    })(e9);
  } };
};
function si(e9, t3) {
  e9.prototype = Object.create(t3.prototype), e9.prototype.constructor = e9, ai(e9, t3);
}
function ai(e9, t3) {
  return ai = Object.setPrototypeOf || function(e10, t4) {
    return e10.__proto__ = t4, e10;
  }, ai(e9, t3);
}
var oi = ti.FileSystemLoader;
var ci = ti.WebLoader;
var li = ti.PrecompiledLoader;
var hi = en.Obj;
var ui = en.EmitterObj;
var pi = kr.handleError;
var fi = kr.Frame;
function di(e9, t3, n2) {
  Gt((function() {
    e9(t3, n2);
  }));
}
var Ei = { type: "code", obj: { root: function(e9, t3, n2, r2, i2) {
  try {
    i2(null, "");
  } catch (e10) {
    i2(pi(e10, null, null));
  }
} } };
var mi = (function(e9) {
  function t3() {
    return e9.apply(this, arguments) || this;
  }
  si(t3, e9);
  var n2 = t3.prototype;
  return n2.init = function(e10, t4) {
    var n3 = this;
    t4 = this.opts = t4 || {}, this.opts.dev = !!t4.dev, this.opts.autoescape = null == t4.autoescape || t4.autoescape, this.opts.throwOnUndefined = !!t4.throwOnUndefined, this.opts.trimBlocks = !!t4.trimBlocks, this.opts.lstripBlocks = !!t4.lstripBlocks, this.loaders = [], e10 ? this.loaders = je.isArray(e10) ? e10 : [e10] : oi ? this.loaders = [new oi("views")] : ci && (this.loaders = [new ci("/views")]), "undefined" != typeof window && window.jinja2Precompiled && this.loaders.unshift(new li(window.jinja2Precompiled)), this._initLoaders(), this.globals = ii(), this.filters = {}, this.tests = {}, this.asyncFilters = [], this.extensions = {}, this.extensionsList = [], je._entries(wr).forEach((function(e11) {
      var t5 = e11[0], r2 = e11[1];
      return n3.addFilter(t5, r2);
    })), je._entries(ni).forEach((function(e11) {
      var t5 = e11[0], r2 = e11[1];
      return n3.addTest(t5, r2);
    }));
  }, n2._initLoaders = function() {
    var e10 = this;
    this.loaders.forEach((function(t4) {
      t4.cache = {}, "function" == typeof t4.on && (t4.on("update", (function(n3, r2) {
        t4.cache[n3] = null, e10.emit("update", n3, r2, t4);
      })), t4.on("load", (function(n3, r2) {
        e10.emit("load", n3, r2, t4);
      })));
    }));
  }, n2.invalidateCache = function() {
    this.loaders.forEach((function(e10) {
      e10.cache = {};
    }));
  }, n2.addExtension = function(e10, t4) {
    return t4.__name = e10, this.extensions[e10] = t4, this.extensionsList.push(t4), this;
  }, n2.removeExtension = function(e10) {
    var t4 = this.getExtension(e10);
    t4 && (this.extensionsList = je.without(this.extensionsList, t4), delete this.extensions[e10]);
  }, n2.getExtension = function(e10) {
    return this.extensions[e10];
  }, n2.hasExtension = function(e10) {
    return !!this.extensions[e10];
  }, n2.addGlobal = function(e10, t4) {
    return this.globals[e10] = t4, this;
  }, n2.getGlobal = function(e10) {
    if (void 0 === this.globals[e10]) throw new Error("global not found: " + e10);
    return this.globals[e10];
  }, n2.addFilter = function(e10, t4, n3) {
    var r2 = t4;
    return n3 && this.asyncFilters.push(e10), this.filters[e10] = r2, this;
  }, n2.getFilter = function(e10) {
    if (!this.filters[e10]) throw new Error("filter not found: " + e10);
    return this.filters[e10];
  }, n2.addTest = function(e10, t4) {
    return this.tests[e10] = t4, this;
  }, n2.getTest = function(e10) {
    if (!this.tests[e10]) throw new Error("test not found: " + e10);
    return this.tests[e10];
  }, n2.resolveTemplate = function(e10, t4, n3) {
    return !(!e10.isRelative || !t4) && e10.isRelative(n3) && e10.resolve ? e10.resolve(t4, n3) : n3;
  }, n2.getTemplate = function(e10, t4, n3, r2, i2) {
    var s2, a2 = this, o2 = this, c2 = null;
    if (e10 && e10.raw && (e10 = e10.raw), je.isFunction(n3) && (i2 = n3, n3 = null, t4 = t4 || false), je.isFunction(t4) && (i2 = t4, t4 = false), e10 instanceof _i) c2 = e10;
    else {
      if ("string" != typeof e10) throw new Error("template names must be a string: " + e10);
      for (var l2 = 0; l2 < this.loaders.length; l2++) {
        var h2 = this.loaders[l2];
        if (c2 = h2.cache[this.resolveTemplate(h2, n3, e10)]) break;
      }
    }
    if (c2) return t4 && c2.compile(), i2 ? void i2(null, c2) : c2;
    return je.asyncIter(this.loaders, (function(t5, r3, i3, s3) {
      function a3(e11, n4) {
        e11 ? s3(e11) : n4 ? (n4.loader = t5, s3(null, n4)) : i3();
      }
      e10 = o2.resolveTemplate(t5, n3, e10), t5.async ? t5.getSource(e10, a3) : a3(null, t5.getSource(e10));
    }), (function(n4, o3) {
      if (o3 || n4 || r2 || (n4 = new Error("template not found: " + e10)), n4) {
        if (i2) return void i2(n4);
        throw n4;
      }
      var c3;
      o3 ? (c3 = new _i(o3.src, a2, o3.path, t4), o3.noCache || (o3.loader.cache[e10] = c3)) : c3 = new _i(Ei, a2, "", t4), i2 ? i2(null, c3) : s2 = c3;
    })), s2;
  }, n2.express = function(e10) {
    return (function(e11, t4) {
      function n3(e12, t5) {
        if (this.name = e12, this.path = e12, this.defaultEngine = t5.defaultEngine, this.ext = Kr.extname(e12), !this.ext && !this.defaultEngine) throw new Error("No default engine was specified and no extension was provided.");
        this.ext || (this.name += this.ext = ("." !== this.defaultEngine[0] ? "." : "") + this.defaultEngine);
      }
      return n3.prototype.render = function(t5, n4) {
        e11.render(this.name, t5, n4);
      }, t4.set("view", n3), t4.set("jinja2Env", e11), e11;
    })(this, e10);
  }, n2.render = function(e10, t4, n3) {
    je.isFunction(t4) && (n3 = t4, t4 = null);
    var r2 = null;
    return this.getTemplate(e10, (function(e11, i2) {
      if (e11 && n3) di(n3, e11);
      else {
        if (e11) throw e11;
        r2 = i2.render(t4, n3);
      }
    })), r2;
  }, n2.renderString = function(e10, t4, n3, r2) {
    return je.isFunction(n3) && (r2 = n3, n3 = {}), new _i(e10, this, (n3 = n3 || {}).path).render(t4, r2);
  }, n2.waterfall = function(e10, t4, n3) {
    return qt(e10, t4, n3);
  }, t3;
})(ui);
var Ti = (function(e9) {
  function t3() {
    return e9.apply(this, arguments) || this;
  }
  si(t3, e9);
  var n2 = t3.prototype;
  return n2.init = function(e10, t4, n3) {
    var r2 = this;
    this.env = n3 || new mi(), this.ctx = je.extend({}, e10), this.blocks = {}, this.exported = [], je.keys(t4).forEach((function(e11) {
      r2.addBlock(e11, t4[e11]);
    }));
  }, n2.lookup = function(e10) {
    return e10 in this.env.globals && !(e10 in this.ctx) ? this.env.globals[e10] : this.ctx[e10];
  }, n2.setVariable = function(e10, t4) {
    this.ctx[e10] = t4;
  }, n2.getVariables = function() {
    return this.ctx;
  }, n2.addBlock = function(e10, t4) {
    return this.blocks[e10] = this.blocks[e10] || [], this.blocks[e10].push(t4), this;
  }, n2.getBlock = function(e10) {
    if (!this.blocks[e10]) throw new Error('unknown block "' + e10 + '"');
    return this.blocks[e10][0];
  }, n2.getSuper = function(e10, t4, n3, r2, i2, s2) {
    var a2 = je.indexOf(this.blocks[t4] || [], n3), o2 = this.blocks[t4][a2 + 1];
    if (-1 === a2 || !o2) throw new Error('no super block available for "' + t4 + '"');
    o2(e10, this, r2, i2, s2);
  }, n2.addExport = function(e10) {
    this.exported.push(e10);
  }, n2.getExported = function() {
    var e10 = this, t4 = {};
    return this.exported.forEach((function(n3) {
      t4[n3] = e10.ctx[n3];
    })), t4;
  }, t3;
})(hi);
var _i = (function(e9) {
  function t3() {
    return e9.apply(this, arguments) || this;
  }
  si(t3, e9);
  var n2 = t3.prototype;
  return n2.init = function(e10, t4, n3, r2) {
    if (this.env = t4 || new mi(), je.isObject(e10)) switch (e10.type) {
      case "code":
        this.tmplProps = e10.obj;
        break;
      case "string":
        this.tmplStr = e10.obj;
        break;
      default:
        throw new Error("Unexpected template object type " + e10.type + "; expected 'code', or 'string'");
    }
    else {
      if (!je.isString(e10)) throw new Error("src must be a string or an object describing the source");
      this.tmplStr = e10;
    }
    if (this.path = n3, r2) try {
      this._compile();
    } catch (e11) {
      throw je._prettifyError(this.path, this.env.opts.dev, e11);
    }
    else this.compiled = false;
  }, n2.render = function(e10, t4, n3) {
    var r2 = this;
    "function" == typeof e10 ? (n3 = e10, e10 = {}) : "function" == typeof t4 && (n3 = t4, t4 = null);
    var i2 = !t4;
    try {
      this.compile();
    } catch (e11) {
      var s2 = je._prettifyError(this.path, this.env.opts.dev, e11);
      if (n3) return di(n3, s2);
      throw s2;
    }
    var a2 = new Ti(e10 || {}, this.blocks, this.env), o2 = t4 ? t4.push(true) : new fi();
    o2.topLevel = true;
    var c2 = null, l2 = false;
    return this.rootRenderFunc(this.env, a2, o2, kr, (function(e11, t5) {
      if (!l2 || !n3 || void 0 === t5) if (e11 && (e11 = je._prettifyError(r2.path, r2.env.opts.dev, e11), l2 = true), n3) i2 ? di(n3, e11, t5) : n3(e11, t5);
      else {
        if (e11) throw e11;
        c2 = t5;
      }
    })), c2;
  }, n2.getExported = function(e10, t4, n3) {
    "function" == typeof e10 && (n3 = e10, e10 = {}), "function" == typeof t4 && (n3 = t4, t4 = null);
    try {
      this.compile();
    } catch (e11) {
      if (n3) return n3(e11);
      throw e11;
    }
    var r2 = t4 ? t4.push() : new fi();
    r2.topLevel = true;
    var i2 = new Ti(e10 || {}, this.blocks, this.env);
    this.rootRenderFunc(this.env, i2, r2, kr, (function(e11) {
      e11 ? n3(e11, null) : n3(null, i2.getExported());
    }));
  }, n2.compile = function() {
    this.compiled || this._compile();
  }, n2._compile = function() {
    var e10;
    if (this.tmplProps) e10 = this.tmplProps;
    else {
      var t4 = xr.compile(this.tmplStr, this.env.asyncFilters, this.env.extensionsList, this.path, this.env.opts);
      e10 = new Function(t4)();
    }
    this.blocks = this._getBlocks(e10), this.rootRenderFunc = e10.root, this.compiled = true;
  }, n2._getBlocks = function(e10) {
    var t4 = {};
    return je.keys(e10).forEach((function(n3) {
      "b_" === n3.slice(0, 2) && (t4[n3.slice(2)] = e10[n3]);
    })), t4;
  }, t3;
})(hi);
var Ai = { Environment: mi, Template: _i };
je._prettifyError;
var gi;
var Ni = Ai.Environment;
function Ci(e9, t3) {
  var n2;
  return t3 = t3 || {}, je.isObject(e9) && (t3 = e9, e9 = null), ti.FileSystemLoader ? n2 = new ti.FileSystemLoader(e9, { watch: t3.watch, noCache: t3.noCache }) : ti.WebLoader && (n2 = new ti.WebLoader(e9, { useCache: t3.web && t3.web.useCache, async: t3.web && t3.web.async })), gi = new Ni(n2, t3), t3 && t3.express && gi.express(t3.express), gi;
}
ti.FileSystemLoader, ti.NodeResolveLoader, ti.PrecompiledLoader, ti.WebLoader;
var Ii = function(e9, t3, n2) {
  return gi || Ci(), gi.renderString(e9, t3, n2);
};
var Si = function() {
  return Si = Object.assign || function(e9) {
    for (var t3, n2 = 1, r2 = arguments.length; n2 < r2; n2++) for (var i2 in t3 = arguments[n2]) Object.prototype.hasOwnProperty.call(t3, i2) && (e9[i2] = t3[i2]);
    return e9;
  }, Si.apply(this, arguments);
};
function bi(e9, t3, n2) {
  return e9 ? e9(null != t3 ? t3 : e9._root.children, null, void 0, n2).toString() : "";
}
function Oi(e9, t3) {
  return bi(this, (function(e10, t4) {
    return !t4 && "object" == typeof e10 && null != e10 && !("length" in e10) && !("type" in e10);
  })(e9) ? void (t3 = e9) : e9, Si(Si(Si({}, n), null == this ? void 0 : this._options), i(null != t3 ? t3 : {})));
}
function yi(e9) {
  return bi(this, e9, Si(Si({}, this._options), { xmlMode: true }));
}
function Li(e9) {
  for (var t3 = e9 || (this ? this.root() : []), n2 = "", r2 = 0; r2 < t3.length; r2++) n2 += z(t3[r2]);
  return n2;
}
function ki(e9, t3, r2) {
  if (void 0 === r2 && (r2 = "boolean" == typeof t3 && t3), !e9 || "string" != typeof e9) return null;
  "boolean" == typeof t3 && (r2 = t3);
  var i2 = this.load(e9, n, false);
  return r2 || i2("script").remove(), i2.root()[0].children.slice();
}
function vi() {
  return this(this._root);
}
function Di(e9, t3) {
  if (t3 === e9) return false;
  for (var n2 = t3; n2 && n2 !== n2.parent; ) if ((n2 = n2.parent) === e9) return true;
  return false;
}
function Ri(e9, t3) {
  if (Mi(e9) && Mi(t3)) {
    for (var n2 = e9.length, r2 = +t3.length, i2 = 0; i2 < r2; i2++) e9[n2++] = t3[i2];
    return e9.length = n2, e9;
  }
}
function Mi(e9) {
  if (Array.isArray(e9)) return true;
  if ("object" != typeof e9 || !Object.prototype.hasOwnProperty.call(e9, "length") || "number" != typeof e9.length || e9.length < 0) return false;
  for (var t3 = 0; t3 < e9.length; t3++) if (!(t3 in e9)) return false;
  return true;
}
var Pi;
var xi = Object.freeze({ __proto__: null, html: Oi, xml: yi, text: Li, parseHTML: ki, root: vi, contains: Di, merge: Ri, jp: function(e9, t3) {
  return He({ path: e9, json: t3 });
}, jpo: function(e9) {
  return He(e9);
}, jinja2: function(e9, t3) {
  return Ii(e9, t3);
} });
function wi(e9) {
  return null != e9.cheerio;
}
function Bi(e9, t3) {
  for (var n2 = e9.length, r2 = 0; r2 < n2; r2++) t3(e9[r2], r2);
  return e9;
}
function Fi(e9) {
  var t3 = "length" in e9 ? Array.prototype.map.call(e9, (function(e10) {
    return v2(e10, true);
  })) : [v2(e9, true)], n2 = new N(t3);
  return t3.forEach((function(e10) {
    e10.parent = n2;
  })), t3;
}
function Ui(e9) {
  var t3 = e9.indexOf("<");
  if (t3 < 0 || t3 > e9.length - 3) return false;
  var n2 = e9.charCodeAt(t3 + 1);
  return (n2 >= Pi.LowerA && n2 <= Pi.LowerZ || n2 >= Pi.UpperA && n2 <= Pi.UpperZ || n2 === Pi.Exclamation) && e9.includes(">", t3 + 2);
}
!(function(e9) {
  e9[e9.LowerA = 97] = "LowerA", e9[e9.LowerZ = 122] = "LowerZ", e9[e9.UpperA = 65] = "UpperA", e9[e9.UpperZ = 90] = "UpperZ", e9[e9.Exclamation = 33] = "Exclamation";
})(Pi || (Pi = {}));
var Hi = Object.prototype.hasOwnProperty;
var Gi = /\s+/;
var Yi = { null: null, true: true, false: false };
var qi = /^(?:autofocus|autoplay|async|checked|controls|defer|disabled|hidden|loop|multiple|open|readonly|required|scoped|selected)$/i;
var Ki = /^{[^]*}$|^\[[^]*]$/;
function ji(e9, t3, n2) {
  var r2;
  if (e9 && I(e9)) return null !== (r2 = e9.attribs) && void 0 !== r2 || (e9.attribs = {}), t3 ? Hi.call(e9.attribs, t3) ? !n2 && qi.test(t3) ? t3 : e9.attribs[t3] : "option" === e9.name && "value" === t3 ? Li(e9.children) : "input" !== e9.name || "radio" !== e9.attribs.type && "checkbox" !== e9.attribs.type || "value" !== t3 ? void 0 : "on" : e9.attribs;
}
function Vi(e9, t3, n2) {
  null === n2 ? zi(e9, t3) : e9.attribs[t3] = "".concat(n2);
}
function Wi(e9, t3, n2) {
  return t3 in e9 ? e9[t3] : !n2 && qi.test(t3) ? void 0 !== ji(e9, t3, false) : ji(e9, t3, n2);
}
function Qi(e9, t3, n2, r2) {
  t3 in e9 ? e9[t3] = n2 : Vi(e9, t3, !r2 && qi.test(t3) ? n2 ? "" : null : "".concat(n2));
}
function Xi(e9, t3, n2) {
  var r2, i2 = e9;
  null !== (r2 = i2.data) && void 0 !== r2 || (i2.data = {}), "object" == typeof t3 ? Object.assign(i2.data, t3) : "string" == typeof t3 && void 0 !== n2 && (i2.data[t3] = n2);
}
function $i(e9, t3) {
  var n2, r2, i2, s2;
  null == t3 ? r2 = (n2 = Object.keys(e9.attribs).filter((function(e10) {
    return e10.startsWith("data-");
  }))).map((function(e10) {
    return e10.slice("data-".length).replace(/[_.-](\w|$)/g, (function(e11, t4) {
      return t4.toUpperCase();
    }));
  })) : (n2 = ["data-" + (s2 = t3, s2.replace(/[A-Z]/g, "-$&").toLowerCase())], r2 = [t3]);
  for (var a2 = 0; a2 < n2.length; ++a2) {
    var o2 = n2[a2], c2 = r2[a2];
    if (Hi.call(e9.attribs, o2) && !Hi.call(e9.data, c2)) {
      if (i2 = e9.attribs[o2], Hi.call(Yi, i2)) i2 = Yi[i2];
      else if (i2 === String(Number(i2))) i2 = Number(i2);
      else if (Ki.test(i2)) try {
        i2 = JSON.parse(i2);
      } catch (e10) {
      }
      e9.data[c2] = i2;
    }
  }
  return null == t3 ? e9.data : i2;
}
function zi(e9, t3) {
  e9.attribs && Hi.call(e9.attribs, t3) && delete e9.attribs[t3];
}
function Ji(e9) {
  return e9 ? e9.trim().split(Gi) : [];
}
var Zi;
var es;
var ts = Object.freeze({ __proto__: null, attr: function(e9, t3) {
  if ("object" == typeof e9 || void 0 !== t3) {
    if ("function" == typeof t3) {
      if ("string" != typeof e9) throw new Error("Bad combination of arguments.");
      return Bi(this, (function(n2, r2) {
        I(n2) && Vi(n2, e9, t3.call(n2, r2, n2.attribs[e9]));
      }));
    }
    return Bi(this, (function(n2) {
      I(n2) && ("object" == typeof e9 ? Object.keys(e9).forEach((function(t4) {
        var r2 = e9[t4];
        Vi(n2, t4, r2);
      })) : Vi(n2, e9, t3));
    }));
  }
  return arguments.length > 1 ? this : ji(this[0], e9, this.options.xmlMode);
}, prop: function(e9, t3) {
  var n2, r2 = this;
  if ("string" == typeof e9 && void 0 === t3) {
    var i2 = this[0];
    if (!i2 || !I(i2)) return;
    switch (e9) {
      case "style":
        var s2 = this.css(), a2 = Object.keys(s2);
        return a2.forEach((function(e10, t4) {
          s2[t4] = e10;
        })), s2.length = a2.length, s2;
      case "tagName":
      case "nodeName":
        return i2.name.toUpperCase();
      case "href":
      case "src":
        var o2 = null === (n2 = i2.attribs) || void 0 === n2 ? void 0 : n2[e9];
        return "undefined" == typeof URL || ("href" !== e9 || "a" !== i2.tagName && "link" !== i2.name) && ("src" !== e9 || "img" !== i2.tagName && "iframe" !== i2.tagName && "audio" !== i2.tagName && "video" !== i2.tagName && "source" !== i2.tagName) || void 0 === o2 || !this.options.baseURI ? o2 : new URL(o2, this.options.baseURI).href;
      case "innerText":
        return J(i2);
      case "textContent":
        return z(i2);
      case "outerHTML":
        return this.clone().wrap("<container />").parent().html();
      case "innerHTML":
        return this.html();
      default:
        return Wi(i2, e9, this.options.xmlMode);
    }
  }
  if ("object" == typeof e9 || void 0 !== t3) {
    if ("function" == typeof t3) {
      if ("object" == typeof e9) throw new Error("Bad combination of arguments.");
      return Bi(this, (function(n3, i3) {
        I(n3) && Qi(n3, e9, t3.call(n3, i3, Wi(n3, e9, r2.options.xmlMode)), r2.options.xmlMode);
      }));
    }
    return Bi(this, (function(n3) {
      I(n3) && ("object" == typeof e9 ? Object.keys(e9).forEach((function(t4) {
        var i3 = e9[t4];
        Qi(n3, t4, i3, r2.options.xmlMode);
      })) : Qi(n3, e9, t3, r2.options.xmlMode));
    }));
  }
}, data: function(e9, t3) {
  var n2, r2 = this[0];
  if (r2 && I(r2)) {
    var i2 = r2;
    return null !== (n2 = i2.data) && void 0 !== n2 || (i2.data = {}), e9 ? "object" == typeof e9 || void 0 !== t3 ? (Bi(this, (function(n3) {
      I(n3) && ("object" == typeof e9 ? Xi(n3, e9) : Xi(n3, e9, t3));
    })), this) : Hi.call(i2.data, e9) ? i2.data[e9] : $i(i2, e9) : $i(i2);
  }
}, val: function(e9) {
  var t3 = 0 === arguments.length, n2 = this[0];
  if (!n2 || !I(n2)) return t3 ? void 0 : this;
  switch (n2.name) {
    case "textarea":
      return this.text(e9);
    case "select":
      var r2 = this.find("option:selected");
      if (!t3) {
        if (null == this.attr("multiple") && "object" == typeof e9) return this;
        this.find("option").removeAttr("selected");
        for (var i2 = "object" != typeof e9 ? [e9] : e9, s2 = 0; s2 < i2.length; s2++) this.find('option[value="'.concat(i2[s2], '"]')).attr("selected", "");
        return this;
      }
      return this.attr("multiple") ? r2.toArray().map((function(e10) {
        return Li(e10.children);
      })) : r2.attr("value");
    case "input":
    case "option":
      return t3 ? this.attr("value") : this.attr("value", e9);
  }
}, removeAttr: function(e9) {
  for (var t3 = Ji(e9), n2 = function(e10) {
    Bi(r2, (function(n3) {
      I(n3) && zi(n3, t3[e10]);
    }));
  }, r2 = this, i2 = 0; i2 < t3.length; i2++) n2(i2);
  return this;
}, hasClass: function(e9) {
  return this.toArray().some((function(t3) {
    var n2 = I(t3) && t3.attribs.class, r2 = -1;
    if (n2 && e9.length) for (; (r2 = n2.indexOf(e9, r2 + 1)) > -1; ) {
      var i2 = r2 + e9.length;
      if ((0 === r2 || Gi.test(n2[r2 - 1])) && (i2 === n2.length || Gi.test(n2[i2]))) return true;
    }
    return false;
  }));
}, addClass: function e6(t3) {
  if ("function" == typeof t3) return Bi(this, (function(n3, r3) {
    if (I(n3)) {
      var i3 = n3.attribs.class || "";
      e6.call([n3], t3.call(n3, r3, i3));
    }
  }));
  if (!t3 || "string" != typeof t3) return this;
  for (var n2 = t3.split(Gi), r2 = this.length, i2 = 0; i2 < r2; i2++) {
    var s2 = this[i2];
    if (I(s2)) {
      var a2 = ji(s2, "class", false);
      if (a2) {
        for (var o2 = " ".concat(a2, " "), c2 = 0; c2 < n2.length; c2++) {
          var l2 = "".concat(n2[c2], " ");
          o2.includes(" ".concat(l2)) || (o2 += l2);
        }
        Vi(s2, "class", o2.trim());
      } else Vi(s2, "class", n2.join(" ").trim());
    }
  }
  return this;
}, removeClass: function e7(t3) {
  if ("function" == typeof t3) return Bi(this, (function(n3, r3) {
    I(n3) && e7.call([n3], t3.call(n3, r3, n3.attribs.class || ""));
  }));
  var n2 = Ji(t3), r2 = n2.length, i2 = 0 === arguments.length;
  return Bi(this, (function(e9) {
    if (I(e9)) if (i2) e9.attribs.class = "";
    else {
      for (var t4 = Ji(e9.attribs.class), s2 = false, a2 = 0; a2 < r2; a2++) {
        var o2 = t4.indexOf(n2[a2]);
        o2 >= 0 && (t4.splice(o2, 1), s2 = true, a2--);
      }
      s2 && (e9.attribs.class = t4.join(" "));
    }
  }));
}, toggleClass: function e8(t3, n2) {
  if ("function" == typeof t3) return Bi(this, (function(r3, i3) {
    I(r3) && e8.call([r3], t3.call(r3, i3, r3.attribs.class || "", n2), n2);
  }));
  if (!t3 || "string" != typeof t3) return this;
  for (var r2 = t3.split(Gi), i2 = r2.length, s2 = "boolean" == typeof n2 ? n2 ? 1 : -1 : 0, a2 = this.length, o2 = 0; o2 < a2; o2++) {
    var c2 = this[o2];
    if (I(c2)) {
      for (var l2 = Ji(c2.attribs.class), h2 = 0; h2 < i2; h2++) {
        var u2 = l2.indexOf(r2[h2]);
        s2 >= 0 && u2 < 0 ? l2.push(r2[h2]) : s2 <= 0 && u2 >= 0 && l2.splice(u2, 1);
      }
      c2.attribs.class = l2.join(" ");
    }
  }
  return this;
} });
!(function(e9) {
  e9.Attribute = "attribute", e9.Pseudo = "pseudo", e9.PseudoElement = "pseudo-element", e9.Tag = "tag", e9.Universal = "universal", e9.Adjacent = "adjacent", e9.Child = "child", e9.Descendant = "descendant", e9.Parent = "parent", e9.Sibling = "sibling", e9.ColumnCombinator = "column-combinator";
})(Zi || (Zi = {})), (function(e9) {
  e9.Any = "any", e9.Element = "element", e9.End = "end", e9.Equals = "equals", e9.Exists = "exists", e9.Hyphen = "hyphen", e9.Not = "not", e9.Start = "start";
})(es || (es = {}));
var ns = /^[^\\#]?(?:\\(?:[\da-f]{1,6}\s?|.)|[\w\-\u00b0-\uFFFF])+/;
var rs = /\\([\da-f]{1,6}\s?|(\s)|.)/gi;
var is = /* @__PURE__ */ new Map([[126, es.Element], [94, es.Start], [36, es.End], [42, es.Any], [33, es.Not], [124, es.Hyphen]]);
var ss = /* @__PURE__ */ new Set(["has", "not", "matches", "is", "where", "host", "host-context"]);
function as(e9) {
  switch (e9.type) {
    case Zi.Adjacent:
    case Zi.Child:
    case Zi.Descendant:
    case Zi.Parent:
    case Zi.Sibling:
    case Zi.ColumnCombinator:
      return true;
    default:
      return false;
  }
}
var os2 = /* @__PURE__ */ new Set(["contains", "icontains"]);
function cs(e9, t3, n2) {
  const r2 = parseInt(t3, 16) - 65536;
  return r2 != r2 || n2 ? t3 : r2 < 0 ? String.fromCharCode(r2 + 65536) : String.fromCharCode(r2 >> 10 | 55296, 1023 & r2 | 56320);
}
function ls(e9) {
  return e9.replace(rs, cs);
}
function hs(e9) {
  return 39 === e9 || 34 === e9;
}
function us(e9) {
  return 32 === e9 || 9 === e9 || 10 === e9 || 12 === e9 || 13 === e9;
}
function ps(e9) {
  const t3 = [], n2 = fs(t3, `${e9}`, 0);
  if (n2 < e9.length) throw new Error(`Unmatched selector: ${e9.slice(n2)}`);
  return t3;
}
function fs(e9, t3, n2) {
  let r2 = [];
  function i2(e10) {
    const r3 = t3.slice(n2 + e10).match(ns);
    if (!r3) throw new Error(`Expected name, found ${t3.slice(n2)}`);
    const [i3] = r3;
    return n2 += e10 + i3.length, ls(i3);
  }
  function s2(e10) {
    for (n2 += e10; n2 < t3.length && us(t3.charCodeAt(n2)); ) n2++;
  }
  function a2() {
    const e10 = n2 += 1;
    let r3 = 1;
    for (; r3 > 0 && n2 < t3.length; n2++) 40 !== t3.charCodeAt(n2) || o2(n2) ? 41 !== t3.charCodeAt(n2) || o2(n2) || r3-- : r3++;
    if (r3) throw new Error("Parenthesis not matched");
    return ls(t3.slice(e10, n2 - 1));
  }
  function o2(e10) {
    let n3 = 0;
    for (; 92 === t3.charCodeAt(--e10); ) n3++;
    return 1 == (1 & n3);
  }
  function c2() {
    if (r2.length > 0 && as(r2[r2.length - 1])) throw new Error("Did not expect successive traversals.");
  }
  function l2(e10) {
    r2.length > 0 && r2[r2.length - 1].type === Zi.Descendant ? r2[r2.length - 1].type = e10 : (c2(), r2.push({ type: e10 }));
  }
  function h2(e10, t4) {
    r2.push({ type: Zi.Attribute, name: e10, action: t4, value: i2(1), namespace: null, ignoreCase: "quirks" });
  }
  function u2() {
    if (r2.length && r2[r2.length - 1].type === Zi.Descendant && r2.pop(), 0 === r2.length) throw new Error("Empty sub-selector");
    e9.push(r2);
  }
  if (s2(0), t3.length === n2) return n2;
  e: for (; n2 < t3.length; ) {
    const e10 = t3.charCodeAt(n2);
    switch (e10) {
      case 32:
      case 9:
      case 10:
      case 12:
      case 13:
        0 !== r2.length && r2[0].type === Zi.Descendant || (c2(), r2.push({ type: Zi.Descendant })), s2(1);
        break;
      case 62:
        l2(Zi.Child), s2(1);
        break;
      case 60:
        l2(Zi.Parent), s2(1);
        break;
      case 126:
        l2(Zi.Sibling), s2(1);
        break;
      case 43:
        l2(Zi.Adjacent), s2(1);
        break;
      case 46:
        h2("class", es.Element);
        break;
      case 35:
        h2("id", es.Equals);
        break;
      case 91: {
        let e11;
        s2(1);
        let a3 = null;
        124 === t3.charCodeAt(n2) ? e11 = i2(1) : t3.startsWith("*|", n2) ? (a3 = "*", e11 = i2(2)) : (e11 = i2(0), 124 === t3.charCodeAt(n2) && 61 !== t3.charCodeAt(n2 + 1) && (a3 = e11, e11 = i2(1))), s2(0);
        let c3 = es.Exists;
        const l3 = is.get(t3.charCodeAt(n2));
        if (l3) {
          if (c3 = l3, 61 !== t3.charCodeAt(n2 + 1)) throw new Error("Expected `=`");
          s2(2);
        } else 61 === t3.charCodeAt(n2) && (c3 = es.Equals, s2(1));
        let h3 = "", u3 = null;
        if ("exists" !== c3) {
          if (hs(t3.charCodeAt(n2))) {
            const e13 = t3.charCodeAt(n2);
            let r3 = n2 + 1;
            for (; r3 < t3.length && (t3.charCodeAt(r3) !== e13 || o2(r3)); ) r3 += 1;
            if (t3.charCodeAt(r3) !== e13) throw new Error("Attribute value didn't end");
            h3 = ls(t3.slice(n2 + 1, r3)), n2 = r3 + 1;
          } else {
            const e13 = n2;
            for (; n2 < t3.length && (!us(t3.charCodeAt(n2)) && 93 !== t3.charCodeAt(n2) || o2(n2)); ) n2 += 1;
            h3 = ls(t3.slice(e13, n2));
          }
          s2(0);
          const e12 = 32 | t3.charCodeAt(n2);
          115 === e12 ? (u3 = false, s2(1)) : 105 === e12 && (u3 = true, s2(1));
        }
        if (93 !== t3.charCodeAt(n2)) throw new Error("Attribute selector didn't terminate");
        n2 += 1;
        const p3 = { type: Zi.Attribute, name: e11, action: c3, value: h3, namespace: a3, ignoreCase: u3 };
        r2.push(p3);
        break;
      }
      case 58: {
        if (58 === t3.charCodeAt(n2 + 1)) {
          r2.push({ type: Zi.PseudoElement, name: i2(2).toLowerCase(), data: 40 === t3.charCodeAt(n2) ? a2() : null });
          continue;
        }
        const e11 = i2(1).toLowerCase();
        let s3 = null;
        if (40 === t3.charCodeAt(n2)) if (ss.has(e11)) {
          if (hs(t3.charCodeAt(n2 + 1))) throw new Error(`Pseudo-selector ${e11} cannot be quoted`);
          if (s3 = [], n2 = fs(s3, t3, n2 + 1), 41 !== t3.charCodeAt(n2)) throw new Error(`Missing closing parenthesis in :${e11} (${t3})`);
          n2 += 1;
        } else {
          if (s3 = a2(), os2.has(e11)) {
            const e12 = s3.charCodeAt(0);
            e12 === s3.charCodeAt(s3.length - 1) && hs(e12) && (s3 = s3.slice(1, -1));
          }
          s3 = ls(s3);
        }
        r2.push({ type: Zi.Pseudo, name: e11, data: s3 });
        break;
      }
      case 44:
        u2(), r2 = [], s2(1);
        break;
      default: {
        if (t3.startsWith("/*", n2)) {
          const e11 = t3.indexOf("*/", n2 + 2);
          if (e11 < 0) throw new Error("Comment was not terminated");
          n2 = e11 + 2, 0 === r2.length && s2(0);
          break;
        }
        let a3, o3 = null;
        if (42 === e10) n2 += 1, a3 = "*";
        else if (124 === e10) {
          if (a3 = "", 124 === t3.charCodeAt(n2 + 1)) {
            l2(Zi.ColumnCombinator), s2(2);
            break;
          }
        } else {
          if (!ns.test(t3.slice(n2))) break e;
          a3 = i2(0);
        }
        124 === t3.charCodeAt(n2) && 124 !== t3.charCodeAt(n2 + 1) && (o3 = a3, 42 === t3.charCodeAt(n2 + 1) ? (a3 = "*", n2 += 2) : a3 = i2(1)), r2.push("*" === a3 ? { type: Zi.Universal, namespace: o3 } : { type: Zi.Tag, name: a3, namespace: o3 });
      }
    }
  }
  return u2(), n2;
}
var ds = { trueFunc: function() {
  return true;
}, falseFunc: function() {
  return false;
} };
var Es = ds.trueFunc;
var ms = /* @__PURE__ */ new Map([[Zi.Universal, 50], [Zi.Tag, 30], [Zi.Attribute, 1], [Zi.Pseudo, 0]]);
function Ts(e9) {
  return !ms.has(e9.type);
}
var _s = /* @__PURE__ */ new Map([[es.Exists, 10], [es.Equals, 8], [es.Not, 7], [es.Start, 6], [es.End, 6], [es.Any, 5]]);
function As(e9) {
  const t3 = e9.map(gs);
  for (let n2 = 1; n2 < e9.length; n2++) {
    const r2 = t3[n2];
    if (!(r2 < 0)) for (let i2 = n2 - 1; i2 >= 0 && r2 < t3[i2]; i2--) {
      const n3 = e9[i2 + 1];
      e9[i2 + 1] = e9[i2], e9[i2] = n3, t3[i2 + 1] = t3[i2], t3[i2] = r2;
    }
  }
}
function gs(e9) {
  var t3, n2;
  let r2 = null !== (t3 = ms.get(e9.type)) && void 0 !== t3 ? t3 : -1;
  return e9.type === Zi.Attribute ? (r2 = null !== (n2 = _s.get(e9.action)) && void 0 !== n2 ? n2 : 4, e9.action === es.Equals && "id" === e9.name && (r2 = 9), e9.ignoreCase && (r2 >>= 1)) : e9.type === Zi.Pseudo && (e9.data ? "has" === e9.name || "contains" === e9.name ? r2 = 0 : Array.isArray(e9.data) ? (r2 = Math.min(...e9.data.map(((e10) => Math.min(...e10.map(gs))))), r2 < 0 && (r2 = 0)) : r2 = 2 : r2 = 3), r2;
}
var Ns = /[-[\]{}()*+?.,\\^$|#\s]/g;
function Cs(e9) {
  return e9.replace(Ns, "\\$&");
}
var Is = /* @__PURE__ */ new Set(["accept", "accept-charset", "align", "alink", "axis", "bgcolor", "charset", "checked", "clear", "codetype", "color", "compact", "declare", "defer", "dir", "direction", "disabled", "enctype", "face", "frame", "hreflang", "http-equiv", "lang", "language", "link", "media", "method", "multiple", "nohref", "noresize", "noshade", "nowrap", "readonly", "rel", "rev", "rules", "scope", "scrolling", "selected", "shape", "target", "text", "type", "valign", "valuetype", "vlink"]);
function Ss(e9, t3) {
  return "boolean" == typeof e9.ignoreCase ? e9.ignoreCase : "quirks" === e9.ignoreCase ? !!t3.quirksMode : !t3.xmlMode && Is.has(e9.name);
}
var bs = { equals(e9, t3, n2) {
  const { adapter: r2 } = n2, { name: i2 } = t3;
  let { value: s2 } = t3;
  return Ss(t3, n2) ? (s2 = s2.toLowerCase(), (t4) => {
    const n3 = r2.getAttributeValue(t4, i2);
    return null != n3 && n3.length === s2.length && n3.toLowerCase() === s2 && e9(t4);
  }) : (t4) => r2.getAttributeValue(t4, i2) === s2 && e9(t4);
}, hyphen(e9, t3, n2) {
  const { adapter: r2 } = n2, { name: i2 } = t3;
  let { value: s2 } = t3;
  const a2 = s2.length;
  return Ss(t3, n2) ? (s2 = s2.toLowerCase(), function(t4) {
    const n3 = r2.getAttributeValue(t4, i2);
    return null != n3 && (n3.length === a2 || "-" === n3.charAt(a2)) && n3.substr(0, a2).toLowerCase() === s2 && e9(t4);
  }) : function(t4) {
    const n3 = r2.getAttributeValue(t4, i2);
    return null != n3 && (n3.length === a2 || "-" === n3.charAt(a2)) && n3.substr(0, a2) === s2 && e9(t4);
  };
}, element(e9, t3, n2) {
  const { adapter: r2 } = n2, { name: i2, value: s2 } = t3;
  if (/\s/.test(s2)) return ds.falseFunc;
  const a2 = new RegExp(`(?:^|\\s)${Cs(s2)}(?:$|\\s)`, Ss(t3, n2) ? "i" : "");
  return function(t4) {
    const n3 = r2.getAttributeValue(t4, i2);
    return null != n3 && n3.length >= s2.length && a2.test(n3) && e9(t4);
  };
}, exists: (e9, { name: t3 }, { adapter: n2 }) => (r2) => n2.hasAttrib(r2, t3) && e9(r2), start(e9, t3, n2) {
  const { adapter: r2 } = n2, { name: i2 } = t3;
  let { value: s2 } = t3;
  const a2 = s2.length;
  return 0 === a2 ? ds.falseFunc : Ss(t3, n2) ? (s2 = s2.toLowerCase(), (t4) => {
    const n3 = r2.getAttributeValue(t4, i2);
    return null != n3 && n3.length >= a2 && n3.substr(0, a2).toLowerCase() === s2 && e9(t4);
  }) : (t4) => {
    var n3;
    return !!(null === (n3 = r2.getAttributeValue(t4, i2)) || void 0 === n3 ? void 0 : n3.startsWith(s2)) && e9(t4);
  };
}, end(e9, t3, n2) {
  const { adapter: r2 } = n2, { name: i2 } = t3;
  let { value: s2 } = t3;
  const a2 = -s2.length;
  return 0 === a2 ? ds.falseFunc : Ss(t3, n2) ? (s2 = s2.toLowerCase(), (t4) => {
    var n3;
    return (null === (n3 = r2.getAttributeValue(t4, i2)) || void 0 === n3 ? void 0 : n3.substr(a2).toLowerCase()) === s2 && e9(t4);
  }) : (t4) => {
    var n3;
    return !!(null === (n3 = r2.getAttributeValue(t4, i2)) || void 0 === n3 ? void 0 : n3.endsWith(s2)) && e9(t4);
  };
}, any(e9, t3, n2) {
  const { adapter: r2 } = n2, { name: i2, value: s2 } = t3;
  if ("" === s2) return ds.falseFunc;
  if (Ss(t3, n2)) {
    const t4 = new RegExp(Cs(s2), "i");
    return function(n3) {
      const a2 = r2.getAttributeValue(n3, i2);
      return null != a2 && a2.length >= s2.length && t4.test(a2) && e9(n3);
    };
  }
  return (t4) => {
    var n3;
    return !!(null === (n3 = r2.getAttributeValue(t4, i2)) || void 0 === n3 ? void 0 : n3.includes(s2)) && e9(t4);
  };
}, not(e9, t3, n2) {
  const { adapter: r2 } = n2, { name: i2 } = t3;
  let { value: s2 } = t3;
  return "" === s2 ? (t4) => !!r2.getAttributeValue(t4, i2) && e9(t4) : Ss(t3, n2) ? (s2 = s2.toLowerCase(), (t4) => {
    const n3 = r2.getAttributeValue(t4, i2);
    return (null == n3 || n3.length !== s2.length || n3.toLowerCase() !== s2) && e9(t4);
  }) : (t4) => r2.getAttributeValue(t4, i2) !== s2 && e9(t4);
} };
var Os = Ke((function(e9, t3) {
  Object.defineProperty(t3, "__esModule", { value: true }), t3.parse = void 0;
  var n2 = /* @__PURE__ */ new Set([9, 10, 12, 13, 32]), r2 = "0".charCodeAt(0), i2 = "9".charCodeAt(0);
  t3.parse = function(e10) {
    if ("even" === (e10 = e10.trim().toLowerCase())) return [2, 0];
    if ("odd" === e10) return [2, 1];
    var t4 = 0, s2 = 0, a2 = c2(), o2 = l2();
    if (t4 < e10.length && "n" === e10.charAt(t4) && (t4++, s2 = a2 * (null != o2 ? o2 : 1), h2(), t4 < e10.length ? (a2 = c2(), h2(), o2 = l2()) : a2 = o2 = 0), null === o2 || t4 < e10.length) throw new Error("n-th rule couldn't be parsed ('" + e10 + "')");
    return [s2, a2 * o2];
    function c2() {
      return "-" === e10.charAt(t4) ? (t4++, -1) : ("+" === e10.charAt(t4) && t4++, 1);
    }
    function l2() {
      for (var n3 = t4, s3 = 0; t4 < e10.length && e10.charCodeAt(t4) >= r2 && e10.charCodeAt(t4) <= i2; ) s3 = 10 * s3 + (e10.charCodeAt(t4) - r2), t4++;
      return t4 === n3 ? null : s3;
    }
    function h2() {
      for (; t4 < e10.length && n2.has(e10.charCodeAt(t4)); ) t4++;
    }
  };
}));
qe(Os), Os.parse;
var ys = Ke((function(e9, t3) {
  Object.defineProperty(t3, "__esModule", { value: true }), t3.compile = void 0, t3.compile = function(e10) {
    var t4 = e10[0], n2 = e10[1] - 1;
    if (n2 < 0 && t4 <= 0) return ds.falseFunc;
    if (-1 === t4) return function(e11) {
      return e11 <= n2;
    };
    if (0 === t4) return function(e11) {
      return e11 === n2;
    };
    if (1 === t4) return n2 < 0 ? ds.trueFunc : function(e11) {
      return e11 >= n2;
    };
    var r2 = Math.abs(t4), i2 = (n2 % r2 + r2) % r2;
    return t4 > 1 ? function(e11) {
      return e11 >= n2 && e11 % r2 === i2;
    } : function(e11) {
      return e11 <= n2 && e11 % r2 === i2;
    };
  };
}));
qe(ys), ys.compile;
var Ls = Os;
var ks = ys;
var vs = Ke((function(e9, t3) {
  Object.defineProperty(t3, "__esModule", { value: true }), t3.compile = t3.parse = void 0, Object.defineProperty(t3, "parse", { enumerable: true, get: function() {
    return Ls.parse;
  } }), Object.defineProperty(t3, "compile", { enumerable: true, get: function() {
    return ks.compile;
  } }), t3.default = function(e10) {
    return (0, ks.compile)((0, Ls.parse)(e10));
  };
}));
var Ds = qe(vs);
function Rs(e9, t3) {
  return (n2) => {
    const r2 = t3.getParent(n2);
    return null != r2 && t3.isTag(r2) && e9(n2);
  };
}
vs.compile, vs.parse;
var Ms = { contains: (e9, t3, { adapter: n2 }) => function(r2) {
  return e9(r2) && n2.getText(r2).includes(t3);
}, icontains(e9, t3, { adapter: n2 }) {
  const r2 = t3.toLowerCase();
  return function(t4) {
    return e9(t4) && n2.getText(t4).toLowerCase().includes(r2);
  };
}, "nth-child"(e9, t3, { adapter: n2, equals: r2 }) {
  const i2 = Ds(t3);
  return i2 === ds.falseFunc ? ds.falseFunc : i2 === ds.trueFunc ? Rs(e9, n2) : function(t4) {
    const s2 = n2.getSiblings(t4);
    let a2 = 0;
    for (let e10 = 0; e10 < s2.length && !r2(t4, s2[e10]); e10++) n2.isTag(s2[e10]) && a2++;
    return i2(a2) && e9(t4);
  };
}, "nth-last-child"(e9, t3, { adapter: n2, equals: r2 }) {
  const i2 = Ds(t3);
  return i2 === ds.falseFunc ? ds.falseFunc : i2 === ds.trueFunc ? Rs(e9, n2) : function(t4) {
    const s2 = n2.getSiblings(t4);
    let a2 = 0;
    for (let e10 = s2.length - 1; e10 >= 0 && !r2(t4, s2[e10]); e10--) n2.isTag(s2[e10]) && a2++;
    return i2(a2) && e9(t4);
  };
}, "nth-of-type"(e9, t3, { adapter: n2, equals: r2 }) {
  const i2 = Ds(t3);
  return i2 === ds.falseFunc ? ds.falseFunc : i2 === ds.trueFunc ? Rs(e9, n2) : function(t4) {
    const s2 = n2.getSiblings(t4);
    let a2 = 0;
    for (let e10 = 0; e10 < s2.length; e10++) {
      const i3 = s2[e10];
      if (r2(t4, i3)) break;
      n2.isTag(i3) && n2.getName(i3) === n2.getName(t4) && a2++;
    }
    return i2(a2) && e9(t4);
  };
}, "nth-last-of-type"(e9, t3, { adapter: n2, equals: r2 }) {
  const i2 = Ds(t3);
  return i2 === ds.falseFunc ? ds.falseFunc : i2 === ds.trueFunc ? Rs(e9, n2) : function(t4) {
    const s2 = n2.getSiblings(t4);
    let a2 = 0;
    for (let e10 = s2.length - 1; e10 >= 0; e10--) {
      const i3 = s2[e10];
      if (r2(t4, i3)) break;
      n2.isTag(i3) && n2.getName(i3) === n2.getName(t4) && a2++;
    }
    return i2(a2) && e9(t4);
  };
}, root: (e9, t3, { adapter: n2 }) => (t4) => {
  const r2 = n2.getParent(t4);
  return (null == r2 || !n2.isTag(r2)) && e9(t4);
}, scope(e9, t3, n2, r2) {
  const { equals: i2 } = n2;
  return r2 && 0 !== r2.length ? 1 === r2.length ? (t4) => i2(r2[0], t4) && e9(t4) : (t4) => r2.includes(t4) && e9(t4) : Ms.root(e9, t3, n2);
}, hover: Ps("isHovered"), visited: Ps("isVisited"), active: Ps("isActive") };
function Ps(e9) {
  return function(t3, n2, { adapter: r2 }) {
    const i2 = r2[e9];
    return "function" != typeof i2 ? ds.falseFunc : function(e10) {
      return i2(e10) && t3(e10);
    };
  };
}
var xs = { empty: (e9, { adapter: t3 }) => !t3.getChildren(e9).some(((e10) => t3.isTag(e10) || "" !== t3.getText(e10))), "first-child"(e9, { adapter: t3, equals: n2 }) {
  if (t3.prevElementSibling) return null == t3.prevElementSibling(e9);
  const r2 = t3.getSiblings(e9).find(((e10) => t3.isTag(e10)));
  return null != r2 && n2(e9, r2);
}, "last-child"(e9, { adapter: t3, equals: n2 }) {
  const r2 = t3.getSiblings(e9);
  for (let i2 = r2.length - 1; i2 >= 0; i2--) {
    if (n2(e9, r2[i2])) return true;
    if (t3.isTag(r2[i2])) break;
  }
  return false;
}, "first-of-type"(e9, { adapter: t3, equals: n2 }) {
  const r2 = t3.getSiblings(e9), i2 = t3.getName(e9);
  for (let s2 = 0; s2 < r2.length; s2++) {
    const a2 = r2[s2];
    if (n2(e9, a2)) return true;
    if (t3.isTag(a2) && t3.getName(a2) === i2) break;
  }
  return false;
}, "last-of-type"(e9, { adapter: t3, equals: n2 }) {
  const r2 = t3.getSiblings(e9), i2 = t3.getName(e9);
  for (let s2 = r2.length - 1; s2 >= 0; s2--) {
    const a2 = r2[s2];
    if (n2(e9, a2)) return true;
    if (t3.isTag(a2) && t3.getName(a2) === i2) break;
  }
  return false;
}, "only-of-type"(e9, { adapter: t3, equals: n2 }) {
  const r2 = t3.getName(e9);
  return t3.getSiblings(e9).every(((i2) => n2(e9, i2) || !t3.isTag(i2) || t3.getName(i2) !== r2));
}, "only-child": (e9, { adapter: t3, equals: n2 }) => t3.getSiblings(e9).every(((r2) => n2(e9, r2) || !t3.isTag(r2))) };
function ws(e9, t3, n2, r2) {
  if (null === n2) {
    if (e9.length > r2) throw new Error(`Pseudo-class :${t3} requires an argument`);
  } else if (e9.length === r2) throw new Error(`Pseudo-class :${t3} doesn't have any arguments`);
}
var Bs = { "any-link": ":is(a, area, link)[href]", link: ":any-link:not(:visited)", disabled: ":is(\n        :is(button, input, select, textarea, optgroup, option)[disabled],\n        optgroup[disabled] > option,\n        fieldset[disabled]:not(fieldset[disabled] legend:first-of-type *)\n    )", enabled: ":not(:disabled)", checked: ":is(:is(input[type=radio], input[type=checkbox])[checked], option:selected)", required: ":is(input, select, textarea)[required]", optional: ":is(input, select, textarea):not([required])", selected: "option:is([selected], select:not([multiple]):not(:has(> option[selected])) > :first-of-type)", checkbox: "[type=checkbox]", file: "[type=file]", password: "[type=password]", radio: "[type=radio]", reset: "[type=reset]", image: "[type=image]", submit: "[type=submit]", parent: ":not(:empty)", header: ":is(h1, h2, h3, h4, h5, h6)", button: ":is(button, input[type=button])", input: ":is(input, textarea, select, button)", text: "input:is(:not([type!='']), [type=text])" };
var Fs = {};
function Us(e9, t3) {
  const n2 = t3.getSiblings(e9);
  if (n2.length <= 1) return [];
  const r2 = n2.indexOf(e9);
  return r2 < 0 || r2 === n2.length - 1 ? [] : n2.slice(r2 + 1).filter(t3.isTag);
}
function Hs(e9) {
  return { xmlMode: !!e9.xmlMode, lowerCaseAttributeNames: !!e9.lowerCaseAttributeNames, lowerCaseTags: !!e9.lowerCaseTags, quirksMode: !!e9.quirksMode, cacheResults: !!e9.cacheResults, pseudos: e9.pseudos, adapter: e9.adapter, equals: e9.equals };
}
var Gs = (e9, t3, n2, r2, i2) => {
  const s2 = i2(t3, Hs(n2), r2);
  return s2 === ds.trueFunc ? e9 : s2 === ds.falseFunc ? ds.falseFunc : (t4) => s2(t4) && e9(t4);
};
var Ys = { is: Gs, matches: Gs, where: Gs, not(e9, t3, n2, r2, i2) {
  const s2 = i2(t3, Hs(n2), r2);
  return s2 === ds.falseFunc ? e9 : s2 === ds.trueFunc ? ds.falseFunc : (t4) => !s2(t4) && e9(t4);
}, has(e9, t3, n2, r2, i2) {
  const { adapter: s2 } = n2, a2 = Hs(n2);
  a2.relativeSelector = true;
  const o2 = t3.some(((e10) => e10.some(Ts))) ? [Fs] : void 0, c2 = i2(t3, a2, o2);
  if (c2 === ds.falseFunc) return ds.falseFunc;
  const l2 = (function(e10, t4) {
    return e10 === ds.falseFunc ? ds.falseFunc : (n3) => t4.isTag(n3) && e10(n3);
  })(c2, s2);
  if (o2 && c2 !== ds.trueFunc) {
    const { shouldTestNextSiblings: t4 = false } = c2;
    return (n3) => {
      if (!e9(n3)) return false;
      o2[0] = n3;
      const r3 = s2.getChildren(n3), i3 = t4 ? [...r3, ...Us(n3, s2)] : r3;
      return s2.existsOne(l2, i3);
    };
  }
  return (t4) => e9(t4) && s2.existsOne(l2, s2.getChildren(t4));
} };
function qs(e9, t3) {
  const n2 = t3.getParent(e9);
  return n2 && t3.isTag(n2) ? n2 : null;
}
function Ks(e9, t3, n2, r2, i2) {
  const { adapter: s2, equals: a2 } = n2;
  switch (t3.type) {
    case Zi.PseudoElement:
      throw new Error("Pseudo-elements are not supported by css-select");
    case Zi.ColumnCombinator:
      throw new Error("Column combinators are not yet supported by css-select");
    case Zi.Attribute:
      if (null != t3.namespace) throw new Error("Namespaced attributes are not yet supported by css-select");
      return n2.xmlMode && !n2.lowerCaseAttributeNames || (t3.name = t3.name.toLowerCase()), bs[t3.action](e9, t3, n2);
    case Zi.Pseudo:
      return (function(e10, t4, n3, r3, i3) {
        var s3;
        const { name: a3, data: o2 } = t4;
        if (Array.isArray(o2)) {
          if (!(a3 in Ys)) throw new Error(`Unknown pseudo-class :${a3}(${o2})`);
          return Ys[a3](e10, o2, n3, r3, i3);
        }
        const c2 = null === (s3 = n3.pseudos) || void 0 === s3 ? void 0 : s3[a3], l2 = "string" == typeof c2 ? c2 : Bs[a3];
        if ("string" == typeof l2) {
          if (null != o2) throw new Error(`Pseudo ${a3} doesn't have any arguments`);
          const t5 = ps(l2);
          return Ys.is(e10, t5, n3, r3, i3);
        }
        if ("function" == typeof c2) return ws(c2, a3, o2, 1), (t5) => c2(t5, o2) && e10(t5);
        if (a3 in Ms) return Ms[a3](e10, o2, n3, r3);
        if (a3 in xs) {
          const t5 = xs[a3];
          return ws(t5, a3, o2, 2), (r4) => t5(r4, n3, o2) && e10(r4);
        }
        throw new Error(`Unknown pseudo-class :${a3}`);
      })(e9, t3, n2, r2, i2);
    case Zi.Tag: {
      if (null != t3.namespace) throw new Error("Namespaced tag names are not yet supported by css-select");
      let { name: r3 } = t3;
      return n2.xmlMode && !n2.lowerCaseTags || (r3 = r3.toLowerCase()), function(t4) {
        return s2.getName(t4) === r3 && e9(t4);
      };
    }
    case Zi.Descendant: {
      if (false === n2.cacheResults || "undefined" == typeof WeakSet) return function(t5) {
        let n3 = t5;
        for (; n3 = qs(n3, s2); ) if (e9(n3)) return true;
        return false;
      };
      const t4 = /* @__PURE__ */ new WeakSet();
      return function(n3) {
        let r3 = n3;
        for (; r3 = qs(r3, s2); ) if (!t4.has(r3)) {
          if (s2.isTag(r3) && e9(r3)) return true;
          t4.add(r3);
        }
        return false;
      };
    }
    case "_flexibleDescendant":
      return function(t4) {
        let n3 = t4;
        do {
          if (e9(n3)) return true;
        } while (n3 = qs(n3, s2));
        return false;
      };
    case Zi.Parent:
      return function(t4) {
        return s2.getChildren(t4).some(((t5) => s2.isTag(t5) && e9(t5)));
      };
    case Zi.Child:
      return function(t4) {
        const n3 = s2.getParent(t4);
        return null != n3 && s2.isTag(n3) && e9(n3);
      };
    case Zi.Sibling:
      return function(t4) {
        const n3 = s2.getSiblings(t4);
        for (let r3 = 0; r3 < n3.length; r3++) {
          const i3 = n3[r3];
          if (a2(t4, i3)) break;
          if (s2.isTag(i3) && e9(i3)) return true;
        }
        return false;
      };
    case Zi.Adjacent:
      return s2.prevElementSibling ? function(t4) {
        const n3 = s2.prevElementSibling(t4);
        return null != n3 && e9(n3);
      } : function(t4) {
        const n3 = s2.getSiblings(t4);
        let r3;
        for (let e10 = 0; e10 < n3.length; e10++) {
          const i3 = n3[e10];
          if (a2(t4, i3)) break;
          s2.isTag(i3) && (r3 = i3);
        }
        return !!r3 && e9(r3);
      };
    case Zi.Universal:
      if (null != t3.namespace && "*" !== t3.namespace) throw new Error("Namespaced universal selectors are not yet supported by css-select");
      return e9;
  }
}
function js2(e9) {
  return e9.type === Zi.Pseudo && ("scope" === e9.name || Array.isArray(e9.data) && e9.data.some(((e10) => e10.some(js2))));
}
var Vs = { type: Zi.Descendant };
var Ws = { type: "_flexibleDescendant" };
var Qs = { type: Zi.Pseudo, name: "scope", data: null };
function Xs(e9, t3, n2) {
  var r2;
  e9.forEach(As), n2 = null !== (r2 = t3.context) && void 0 !== r2 ? r2 : n2;
  const i2 = Array.isArray(n2), s2 = n2 && (Array.isArray(n2) ? n2 : [n2]);
  if (false !== t3.relativeSelector) !(function(e10, { adapter: t4 }, n3) {
    const r3 = !!(null == n3 ? void 0 : n3.every(((e11) => {
      const n4 = t4.isTag(e11) && t4.getParent(e11);
      return e11 === Fs || n4 && t4.isTag(n4);
    })));
    for (const t5 of e10) {
      if (t5.length > 0 && Ts(t5[0]) && t5[0].type !== Zi.Descendant) ;
      else {
        if (!r3 || t5.some(js2)) continue;
        t5.unshift(Vs);
      }
      t5.unshift(Qs);
    }
  })(e9, t3, s2);
  else if (e9.some(((e10) => e10.length > 0 && Ts(e10[0])))) throw new Error("Relative selectors are not allowed when the `relativeSelector` option is disabled");
  let a2 = false;
  const o2 = e9.map(((e10) => {
    if (e10.length >= 2) {
      const [t4, n3] = e10;
      t4.type !== Zi.Pseudo || "scope" !== t4.name || (i2 && n3.type === Zi.Descendant ? e10[1] = Ws : n3.type !== Zi.Adjacent && n3.type !== Zi.Sibling || (a2 = true));
    }
    return (function(e11, t4, n3) {
      var r3;
      return e11.reduce(((e12, r4) => e12 === ds.falseFunc ? ds.falseFunc : Ks(e12, r4, t4, n3, Xs)), null !== (r3 = t4.rootFunc) && void 0 !== r3 ? r3 : ds.trueFunc);
    })(e10, t3, s2);
  })).reduce($s, ds.falseFunc);
  return o2.shouldTestNextSiblings = a2, o2;
}
function $s(e9, t3) {
  return t3 === ds.falseFunc || e9 === ds.trueFunc ? e9 : e9 === ds.falseFunc || t3 === ds.trueFunc ? t3 : function(n2) {
    return e9(n2) || t3(n2);
  };
}
var zs = (e9, t3) => e9 === t3;
var Js = { adapter: Se, equals: zs };
var Zs = (ea = Xs, function(e9, t3, n2) {
  const r2 = (function(e10) {
    var t4, n3, r3, i2;
    const s2 = null != e10 ? e10 : Js;
    return null !== (t4 = s2.adapter) && void 0 !== t4 || (s2.adapter = Se), null !== (n3 = s2.equals) && void 0 !== n3 || (s2.equals = null !== (i2 = null === (r3 = s2.adapter) || void 0 === r3 ? void 0 : r3.equals) && void 0 !== i2 ? i2 : zs), s2;
  })(t3);
  return ea(e9, r2, n2);
});
var ea;
function ta(e9, t3, n2 = false) {
  return n2 && (e9 = (function(e10, t4) {
    const n3 = Array.isArray(e10) ? e10.slice(0) : [e10], r2 = n3.length;
    for (let e11 = 0; e11 < r2; e11++) {
      const r3 = Us(n3[e11], t4);
      n3.push(...r3);
    }
    return n3;
  })(e9, t3)), Array.isArray(e9) ? t3.removeSubsets(e9) : t3.getChildren(e9);
}
var na = /* @__PURE__ */ new Set(["first", "last", "eq", "gt", "nth", "lt", "even", "odd"]);
function ra(e9) {
  return "pseudo" === e9.type && (!!na.has(e9.name) || !("not" !== e9.name || !Array.isArray(e9.data)) && e9.data.some(((e10) => e10.some(ra))));
}
function ia(e9) {
  const t3 = [], n2 = [];
  for (const r2 of e9) r2.some(ra) ? t3.push(r2) : n2.push(r2);
  return [n2, t3];
}
var sa = { type: Zi.Universal, namespace: null };
var aa = { type: Zi.Pseudo, name: "scope", data: null };
function oa(e9, t3, n2 = {}) {
  return ca([e9], t3, n2);
}
function ca(e9, t3, n2 = {}) {
  if ("function" == typeof t3) return e9.some(t3);
  const [r2, i2] = ia(ps(t3));
  return r2.length > 0 && e9.some(Zs(r2, n2)) || i2.some(((t4) => ua(t4, e9, n2).length > 0));
}
function la(e9, t3, n2 = {}) {
  return ha(ps(e9), t3, n2);
}
function ha(e9, t3, n2) {
  if (0 === t3.length) return [];
  const [r2, i2] = ia(e9);
  let s2;
  if (r2.length) {
    const e10 = Ea(t3, r2, n2);
    if (0 === i2.length) return e10;
    e10.length && (s2 = new Set(e10));
  }
  for (let e10 = 0; e10 < i2.length && (null == s2 ? void 0 : s2.size) !== t3.length; e10++) {
    const r3 = i2[e10], a2 = s2 ? t3.filter(((e11) => I(e11) && !s2.has(e11))) : t3;
    if (0 === a2.length) break;
    const o2 = ua(r3, t3, n2);
    if (o2.length) if (s2) o2.forEach(((e11) => s2.add(e11)));
    else {
      if (e10 === i2.length - 1) return o2;
      s2 = new Set(o2);
    }
  }
  return void 0 !== s2 ? s2.size === t3.length ? t3 : t3.filter(((e10) => s2.has(e10))) : [];
}
function ua(e9, t3, n2) {
  var r2;
  if (e9.some(as)) {
    const i2 = null !== (r2 = n2.root) && void 0 !== r2 ? r2 : (function(e10) {
      for (; e10.parent; ) e10 = e10.parent;
      return e10;
    })(t3[0]), s2 = { ...n2, context: t3, relativeSelector: false };
    return e9.push(aa), pa(i2, e9, s2, true, t3.length);
  }
  return pa(t3, e9, n2, false, t3.length);
}
function pa(e9, t3, n2, r2, i2) {
  const s2 = t3.findIndex(ra), a2 = t3.slice(0, s2), o2 = t3[s2], c2 = t3.length - 1 === s2 ? i2 : 1 / 0, l2 = (function(e10, t4, n3) {
    const r3 = null != t4 ? parseInt(t4, 10) : NaN;
    switch (e10) {
      case "first":
        return 1;
      case "nth":
      case "eq":
        return isFinite(r3) ? r3 >= 0 ? r3 + 1 : 1 / 0 : 0;
      case "lt":
        return isFinite(r3) ? r3 >= 0 ? Math.min(r3, n3) : 1 / 0 : 0;
      case "gt":
        return isFinite(r3) ? 1 / 0 : 0;
      case "odd":
        return 2 * n3;
      case "even":
        return 2 * n3 - 1;
      case "last":
      case "not":
        return 1 / 0;
    }
  })(o2.name, o2.data, c2);
  if (0 === l2) return [];
  const h2 = (0 !== a2.length || Array.isArray(e9) ? 0 === a2.length ? (Array.isArray(e9) ? e9 : [e9]).filter(I) : r2 || a2.some(as) ? fa(e9, [a2], n2, l2) : Ea(e9, [a2], n2) : Z(e9).filter(I)).slice(0, l2);
  let u2 = (function(e10, t4, n3, r3) {
    const i3 = "string" == typeof n3 ? parseInt(n3, 10) : NaN;
    switch (e10) {
      case "first":
      case "lt":
        return t4;
      case "last":
        return t4.length > 0 ? [t4[t4.length - 1]] : t4;
      case "nth":
      case "eq":
        return isFinite(i3) && Math.abs(i3) < t4.length ? [i3 < 0 ? t4[t4.length + i3] : t4[i3]] : [];
      case "gt":
        return isFinite(i3) ? t4.slice(i3 + 1) : [];
      case "even":
        return t4.filter(((e11, t5) => t5 % 2 == 0));
      case "odd":
        return t4.filter(((e11, t5) => t5 % 2 == 1));
      case "not": {
        const e11 = new Set(ha(n3, t4, r3));
        return t4.filter(((t5) => !e11.has(t5)));
      }
    }
  })(o2.name, h2, o2.data, n2);
  if (0 === u2.length || t3.length === s2 + 1) return u2;
  const p3 = t3.slice(s2 + 1), f2 = p3.some(as);
  if (f2) {
    if (as(p3[0])) {
      const { type: e10 } = p3[0];
      e10 !== Zi.Sibling && e10 !== Zi.Adjacent || (u2 = ta(u2, Se, true)), p3.unshift(sa);
    }
    n2 = { ...n2, relativeSelector: false, rootFunc: (e10) => u2.includes(e10) };
  } else n2.rootFunc && n2.rootFunc !== Es && (n2 = { ...n2, rootFunc: Es });
  return p3.some(ra) ? pa(u2, p3, n2, false, i2) : f2 ? fa(u2, [p3], n2, i2) : Ea(u2, [p3], n2);
}
function fa(e9, t3, n2, r2) {
  return da(e9, Zs(t3, n2, e9), r2);
}
function da(e9, t3, n2 = 1 / 0) {
  return ae(((e10) => I(e10) && t3(e10)), ta(e9, Se, t3.shouldTestNextSiblings), true, n2);
}
function Ea(e9, t3, n2) {
  const r2 = (Array.isArray(e9) ? e9 : [e9]).filter(I);
  if (0 === r2.length) return r2;
  const i2 = Zs(t3, n2);
  return i2 === Es ? r2 : r2.filter(i2);
}
var ma = function(e9, t3, n2) {
  if (n2 || 2 === arguments.length) for (var r2, i2 = 0, s2 = t3.length; i2 < s2; i2++) !r2 && i2 in t3 || (r2 || (r2 = Array.prototype.slice.call(t3, 0, i2)), r2[i2] = t3[i2]);
  return e9.concat(r2 || Array.prototype.slice.call(t3));
};
var Ta = /^\s*[~+]/;
function _a(e9) {
  return function(t3) {
    for (var n2 = [], r2 = 1; r2 < arguments.length; r2++) n2[r2 - 1] = arguments[r2];
    return function(r3) {
      var i2, s2 = e9(t3, this);
      return r3 && (s2 = xa(s2, r3, this.options.xmlMode, null === (i2 = this._root) || void 0 === i2 ? void 0 : i2[0])), this._make(this.length > 1 && s2.length > 1 ? n2.reduce((function(e10, t4) {
        return t4(e10);
      }), s2) : s2);
    };
  };
}
var Aa = _a((function(e9, t3) {
  for (var n2, r2 = [], i2 = 0; i2 < t3.length; i2++) {
    var s2 = e9(t3[i2]);
    r2.push(s2);
  }
  return (n2 = new Array()).concat.apply(n2, r2);
}));
var ga = _a((function(e9, t3) {
  for (var n2 = [], r2 = 0; r2 < t3.length; r2++) {
    var i2 = e9(t3[r2]);
    null !== i2 && n2.push(i2);
  }
  return n2;
}));
function Na(e9) {
  for (var t3 = [], n2 = 1; n2 < arguments.length; n2++) t3[n2 - 1] = arguments[n2];
  var r2 = null, i2 = _a((function(e10, t4) {
    var n3 = [];
    return Bi(t4, (function(t5) {
      for (var i3; (i3 = e10(t5)) && !(null == r2 ? void 0 : r2(i3, n3.length)); t5 = i3) n3.push(i3);
    })), n3;
  })).apply(void 0, ma([e9], t3, false));
  return function(e10, t4) {
    var n3 = this;
    r2 = "string" == typeof e10 ? function(t5) {
      return oa(t5, e10, n3.options);
    } : e10 ? Pa(e10) : null;
    var s2 = i2.call(this, t4);
    return r2 = null, s2;
  };
}
function Ca(e9) {
  return Array.from(new Set(e9));
}
var Ia = ga((function(e9) {
  var t3 = e9.parent;
  return t3 && !L(t3) ? t3 : null;
}), Ca);
var Sa = Aa((function(e9) {
  for (var t3 = []; e9.parent && !L(e9.parent); ) t3.push(e9.parent), e9 = e9.parent;
  return t3;
}), Ee, (function(e9) {
  return e9.reverse();
}));
var ba = Na((function(e9) {
  var t3 = e9.parent;
  return t3 && !L(t3) ? t3 : null;
}), Ee, (function(e9) {
  return e9.reverse();
}));
var Oa = ga((function(e9) {
  return ne(e9);
}));
var ya = Aa((function(e9) {
  for (var t3 = []; e9.next; ) I(e9 = e9.next) && t3.push(e9);
  return t3;
}), Ca);
var La = Na((function(e9) {
  return ne(e9);
}), Ca);
var ka = ga((function(e9) {
  return re(e9);
}));
var va = Aa((function(e9) {
  for (var t3 = []; e9.prev; ) I(e9 = e9.prev) && t3.push(e9);
  return t3;
}), Ca);
var Da = Na((function(e9) {
  return re(e9);
}), Ca);
var Ra = Aa((function(e9) {
  return te(e9).filter((function(t3) {
    return I(t3) && t3 !== e9;
  }));
}), Ee);
var Ma = Aa((function(e9) {
  return Z(e9).filter(I);
}), Ca);
function Pa(e9) {
  return "function" == typeof e9 ? function(t3, n2) {
    return e9.call(t3, n2, t3);
  } : wi(e9) ? function(t3) {
    return Array.prototype.includes.call(e9, t3);
  } : function(t3) {
    return e9 === t3;
  };
}
function xa(e9, t3, n2, r2) {
  return "string" == typeof t3 ? la(t3, e9, { xmlMode: n2, root: r2 }) : e9.filter(Pa(t3));
}
var wa = Object.freeze({ __proto__: null, find: function(e9) {
  var t3;
  if (!e9) return this._make([]);
  var n2 = this.toArray();
  if ("string" != typeof e9) {
    var r2 = wi(e9) ? e9.toArray() : [e9];
    return this._make(r2.filter((function(e10) {
      return n2.some((function(t4) {
        return Di(t4, e10);
      }));
    })));
  }
  var i2 = Ta.test(e9) ? n2 : this.children().toArray(), s2 = { context: n2, root: null === (t3 = this._root) || void 0 === t3 ? void 0 : t3[0], xmlMode: this.options.xmlMode, lowerCaseTags: this.options.lowerCaseTags, lowerCaseAttributeNames: this.options.lowerCaseAttributeNames, pseudos: this.options.pseudos, quirksMode: this.options.quirksMode };
  return this._make((function(e10, t4, n3 = {}, r3 = 1 / 0) {
    if ("function" == typeof e10) return da(t4, e10);
    const [i3, s3] = ia(ps(e10)), a2 = s3.map(((e11) => pa(t4, e11, n3, true, r3)));
    return i3.length && a2.push(fa(t4, i3, n3, r3)), 0 === a2.length ? [] : 1 === a2.length ? a2[0] : Ee(a2.reduce(((e11, t5) => [...e11, ...t5])));
  })(e9, i2, s2));
}, parent: Ia, parents: Sa, parentsUntil: ba, closest: function(e9) {
  var t3, n2 = [];
  if (!e9) return this._make(n2);
  var r2 = { xmlMode: this.options.xmlMode, root: null === (t3 = this._root) || void 0 === t3 ? void 0 : t3[0] }, i2 = "string" == typeof e9 ? function(t4) {
    return oa(t4, e9, r2);
  } : Pa(e9);
  return Bi(this, (function(e10) {
    for (; e10 && I(e10); ) {
      if (i2(e10, 0)) {
        n2.includes(e10) || n2.push(e10);
        break;
      }
      e10 = e10.parent;
    }
  })), this._make(n2);
}, next: Oa, nextAll: ya, nextUntil: La, prev: ka, prevAll: va, prevUntil: Da, siblings: Ra, children: Ma, contents: function() {
  var e9 = this.toArray().reduce((function(e10, t3) {
    return k2(t3) ? e10.concat(t3.children) : e10;
  }), []);
  return this._make(e9);
}, each: function(e9) {
  for (var t3 = 0, n2 = this.length; t3 < n2 && false !== e9.call(this[t3], t3, this[t3]); ) ++t3;
  return this;
}, map: function(e9) {
  for (var t3 = [], n2 = 0; n2 < this.length; n2++) {
    var r2 = this[n2], i2 = e9.call(r2, n2, r2);
    null != i2 && (t3 = t3.concat(i2));
  }
  return this._make(t3);
}, filter: function(e9) {
  var t3;
  return this._make(xa(this.toArray(), e9, this.options.xmlMode, null === (t3 = this._root) || void 0 === t3 ? void 0 : t3[0]));
}, filterArray: xa, is: function(e9) {
  var t3 = this.toArray();
  return "string" == typeof e9 ? ca(t3.filter(I), e9, this.options) : !!e9 && t3.some(Pa(e9));
}, not: function(e9) {
  var t3 = this.toArray();
  if ("string" == typeof e9) {
    var n2 = new Set(la(e9, t3, this.options));
    t3 = t3.filter((function(e10) {
      return !n2.has(e10);
    }));
  } else {
    var r2 = Pa(e9);
    t3 = t3.filter((function(e10, t4) {
      return !r2(e10, t4);
    }));
  }
  return this._make(t3);
}, has: function(e9) {
  var t3 = this;
  return this.filter("string" == typeof e9 ? ":has(".concat(e9, ")") : function(n2, r2) {
    return t3._make(r2).find(e9).length > 0;
  });
}, first: function() {
  return this.length > 1 ? this._make(this[0]) : this;
}, last: function() {
  return this.length > 0 ? this._make(this[this.length - 1]) : this;
}, eq: function(e9) {
  var t3;
  return 0 === (e9 = +e9) && this.length <= 1 ? this : (e9 < 0 && (e9 = this.length + e9), this._make(null !== (t3 = this[e9]) && void 0 !== t3 ? t3 : []));
}, get: function(e9) {
  return null == e9 ? this.toArray() : this[e9 < 0 ? this.length + e9 : e9];
}, toArray: function() {
  return Array.prototype.slice.call(this);
}, index: function(e9) {
  var t3, n2;
  return null == e9 ? (t3 = this.parent().children(), n2 = this[0]) : "string" == typeof e9 ? (t3 = this._make(e9), n2 = this[0]) : (t3 = this, n2 = wi(e9) ? e9[0] : e9), Array.prototype.indexOf.call(t3, n2);
}, slice: function(e9, t3) {
  return this._make(Array.prototype.slice.call(this, e9, t3));
}, end: function() {
  var e9;
  return null !== (e9 = this.prevObject) && void 0 !== e9 ? e9 : this._make([]);
}, add: function(e9, t3) {
  var n2 = this._make(e9, t3), r2 = Ee(ma(ma([], this.get(), true), n2.get(), true));
  return this._make(r2);
}, addBack: function(e9) {
  return this.prevObject ? this.add(e9 ? this.prevObject.filter(e9) : this.prevObject) : this;
} });
function Ba(e9, t3) {
  var n2 = Array.isArray(e9) ? e9 : [e9];
  t3 ? t3.children = n2 : t3 = null;
  for (var r2 = 0; r2 < n2.length; r2++) {
    var i2 = n2[r2];
    i2.parent && i2.parent.children !== n2 && ie(i2), t3 ? (i2.prev = n2[r2 - 1] || null, i2.next = n2[r2 + 1] || null) : i2.prev = i2.next = null, i2.parent = t3;
  }
  return t3;
}
var Fa = function(e9, t3, n2) {
  if (n2 || 2 === arguments.length) for (var r2, i2 = 0, s2 = t3.length; i2 < s2; i2++) !r2 && i2 in t3 || (r2 || (r2 = Array.prototype.slice.call(t3, 0, i2)), r2[i2] = t3[i2]);
  return e9.concat(r2 || Array.prototype.slice.call(t3));
};
function Ua(e9) {
  return function() {
    for (var t3 = this, n2 = [], r2 = 0; r2 < arguments.length; r2++) n2[r2] = arguments[r2];
    var i2 = this.length - 1;
    return Bi(this, (function(r3, s2) {
      if (k2(r3)) {
        var a2 = "function" == typeof n2[0] ? n2[0].call(r3, s2, t3._render(r3.children)) : n2, o2 = t3._makeDomArray(a2, s2 < i2);
        e9(o2, r3.children, r3);
      }
    }));
  };
}
function Ha(e9, t3, n2, r2, i2) {
  for (var s2, a2, o2 = Fa([t3, n2], r2, true), c2 = 0 === t3 ? null : e9[t3 - 1], l2 = t3 + n2 >= e9.length ? null : e9[t3 + n2], h2 = 0; h2 < r2.length; ++h2) {
    var u2 = r2[h2], p3 = u2.parent;
    if (p3) {
      var f2 = p3.children.indexOf(u2);
      f2 > -1 && (p3.children.splice(f2, 1), i2 === p3 && t3 > f2 && o2[0]--);
    }
    u2.parent = i2, u2.prev && (u2.prev.next = null !== (s2 = u2.next) && void 0 !== s2 ? s2 : null), u2.next && (u2.next.prev = null !== (a2 = u2.prev) && void 0 !== a2 ? a2 : null), u2.prev = 0 === h2 ? c2 : r2[h2 - 1], u2.next = h2 === r2.length - 1 ? l2 : r2[h2 + 1];
  }
  return c2 && (c2.next = r2[0]), l2 && (l2.prev = r2[r2.length - 1]), e9.splice.apply(e9, o2);
}
var Ga = Ua((function(e9, t3, n2) {
  Ha(t3, t3.length, 0, e9, n2);
}));
var Ya = Ua((function(e9, t3, n2) {
  Ha(t3, 0, 0, e9, n2);
}));
function qa(e9) {
  return function(t3) {
    for (var n2 = this.length - 1, r2 = this.parents().last(), i2 = 0; i2 < this.length; i2++) {
      var s2 = this[i2], a2 = "function" == typeof t3 ? t3.call(s2, i2, s2) : "string" != typeof t3 || Ui(t3) ? t3 : r2.find(t3).clone(), o2 = this._makeDomArray(a2, i2 < n2)[0];
      if (o2 && k2(o2)) {
        for (var c2 = o2, l2 = 0; l2 < c2.children.length; ) {
          var h2 = c2.children[l2];
          I(h2) ? (c2 = h2, l2 = 0) : l2++;
        }
        e9(s2, c2, [o2]);
      }
    }
    return this;
  };
}
var Ka = qa((function(e9, t3, n2) {
  var r2 = e9.parent;
  if (r2) {
    var i2 = r2.children, s2 = i2.indexOf(e9);
    Ba([e9], t3), Ha(i2, s2, 0, n2, r2);
  }
}));
var ja = qa((function(e9, t3, n2) {
  k2(e9) && (Ba(e9.children, t3), Ba(n2, e9));
}));
var Va = Object.freeze({ __proto__: null, _makeDomArray: function(e9, t3) {
  var n2 = this;
  return null == e9 ? [] : wi(e9) ? t3 ? Fi(e9.get()) : e9.get() : Array.isArray(e9) ? e9.reduce((function(e10, r2) {
    return e10.concat(n2._makeDomArray(r2, t3));
  }), []) : "string" == typeof e9 ? this._parse(e9, this.options, false, null).children : t3 ? Fi([e9]) : [e9];
}, appendTo: function(e9) {
  return (wi(e9) ? e9 : this._make(e9)).append(this), this;
}, prependTo: function(e9) {
  return (wi(e9) ? e9 : this._make(e9)).prepend(this), this;
}, append: Ga, prepend: Ya, wrap: Ka, wrapInner: ja, unwrap: function(e9) {
  var t3 = this;
  return this.parent(e9).not("body").each((function(e10, n2) {
    t3._make(n2).replaceWith(n2.children);
  })), this;
}, wrapAll: function(e9) {
  var t3 = this[0];
  if (t3) {
    for (var n2 = this._make("function" == typeof e9 ? e9.call(t3, 0, t3) : e9).insertBefore(t3), r2 = void 0, i2 = 0; i2 < n2.length; i2++) "tag" === n2[i2].type && (r2 = n2[i2]);
    for (var s2 = 0; r2 && s2 < r2.children.length; ) {
      var a2 = r2.children[s2];
      "tag" === a2.type ? (r2 = a2, s2 = 0) : s2++;
    }
    r2 && this._make(r2).append(this);
  }
  return this;
}, after: function() {
  for (var e9 = this, t3 = [], n2 = 0; n2 < arguments.length; n2++) t3[n2] = arguments[n2];
  var r2 = this.length - 1;
  return Bi(this, (function(n3, i2) {
    var s2 = n3.parent;
    if (k2(n3) && s2) {
      var a2 = s2.children, o2 = a2.indexOf(n3);
      if (!(o2 < 0)) {
        var c2 = "function" == typeof t3[0] ? t3[0].call(n3, i2, e9._render(n3.children)) : t3;
        Ha(a2, o2 + 1, 0, e9._makeDomArray(c2, i2 < r2), s2);
      }
    }
  }));
}, insertAfter: function(e9) {
  var t3 = this;
  "string" == typeof e9 && (e9 = this._make(e9)), this.remove();
  var n2 = [];
  return this._makeDomArray(e9).forEach((function(e10) {
    var r2 = t3.clone().toArray(), i2 = e10.parent;
    if (i2) {
      var s2 = i2.children, a2 = s2.indexOf(e10);
      a2 < 0 || (Ha(s2, a2 + 1, 0, r2, i2), n2.push.apply(n2, r2));
    }
  })), this._make(n2);
}, before: function() {
  for (var e9 = this, t3 = [], n2 = 0; n2 < arguments.length; n2++) t3[n2] = arguments[n2];
  var r2 = this.length - 1;
  return Bi(this, (function(n3, i2) {
    var s2 = n3.parent;
    if (k2(n3) && s2) {
      var a2 = s2.children, o2 = a2.indexOf(n3);
      if (!(o2 < 0)) {
        var c2 = "function" == typeof t3[0] ? t3[0].call(n3, i2, e9._render(n3.children)) : t3;
        Ha(a2, o2, 0, e9._makeDomArray(c2, i2 < r2), s2);
      }
    }
  }));
}, insertBefore: function(e9) {
  var t3 = this, n2 = this._make(e9);
  this.remove();
  var r2 = [];
  return Bi(n2, (function(e10) {
    var n3 = t3.clone().toArray(), i2 = e10.parent;
    if (i2) {
      var s2 = i2.children, a2 = s2.indexOf(e10);
      a2 < 0 || (Ha(s2, a2, 0, n3, i2), r2.push.apply(r2, n3));
    }
  })), this._make(r2);
}, remove: function(e9) {
  return Bi(e9 ? this.filter(e9) : this, (function(e10) {
    ie(e10), e10.prev = e10.next = e10.parent = null;
  })), this;
}, replaceWith: function(e9) {
  var t3 = this;
  return Bi(this, (function(n2, r2) {
    var i2 = n2.parent;
    if (i2) {
      var s2 = i2.children, a2 = "function" == typeof e9 ? e9.call(n2, r2, n2) : e9, o2 = t3._makeDomArray(a2);
      Ba(o2, null);
      var c2 = s2.indexOf(n2);
      Ha(s2, c2, 1, o2, i2), o2.includes(n2) || (n2.parent = n2.prev = n2.next = null);
    }
  }));
}, empty: function() {
  return Bi(this, (function(e9) {
    k2(e9) && (e9.children.forEach((function(e10) {
      e10.next = e10.prev = e10.parent = null;
    })), e9.children.length = 0);
  }));
}, html: function(e9) {
  var t3 = this;
  if (void 0 === e9) {
    var n2 = this[0];
    return n2 && k2(n2) ? this._render(n2.children) : null;
  }
  return Bi(this, (function(n3) {
    k2(n3) && (n3.children.forEach((function(e10) {
      e10.next = e10.prev = e10.parent = null;
    })), Ba(wi(e9) ? e9.toArray() : t3._parse("".concat(e9), t3.options, false, n3).children, n3));
  }));
}, toString: function() {
  return this._render(this);
}, text: function(e9) {
  var t3 = this;
  return void 0 === e9 ? Li(this) : Bi(this, "function" == typeof e9 ? function(n2, r2) {
    return t3._make(n2).text(e9.call(n2, r2, Li([n2])));
  } : function(t4) {
    k2(t4) && (t4.children.forEach((function(e10) {
      e10.next = e10.prev = e10.parent = null;
    })), Ba(new m("".concat(e9)), t4));
  });
}, clone: function() {
  return this._make(Fi(this.get()));
} });
function Wa(e9, t3, n2, r2) {
  if ("string" == typeof t3) {
    var i2 = Qa(e9), s2 = "function" == typeof n2 ? n2.call(e9, r2, i2[t3]) : n2;
    "" === s2 ? delete i2[t3] : null != s2 && (i2[t3] = s2), e9.attribs.style = (a2 = i2, Object.keys(a2).reduce((function(e10, t4) {
      return "".concat(e10).concat(e10 ? " " : "").concat(t4, ": ").concat(a2[t4], ";");
    }), ""));
  } else "object" == typeof t3 && Object.keys(t3).forEach((function(n3, r3) {
    Wa(e9, n3, t3[n3], r3);
  }));
  var a2;
}
function Qa(e9, t3) {
  if (e9 && I(e9)) {
    var n2 = (function(e10) {
      if (!(e10 = (e10 || "").trim())) return {};
      for (var t4, n3 = {}, r3 = 0, i2 = e10.split(";"); r3 < i2.length; r3++) {
        var s2 = i2[r3], a2 = s2.indexOf(":");
        if (a2 < 1 || a2 === s2.length - 1) {
          var o2 = s2.trimEnd();
          o2.length > 0 && void 0 !== t4 && (n3[t4] += ";".concat(o2));
        } else n3[t4 = s2.slice(0, a2).trim()] = s2.slice(a2 + 1).trim();
      }
      return n3;
    })(e9.attribs.style);
    if ("string" == typeof t3) return n2[t3];
    if (Array.isArray(t3)) {
      var r2 = {};
      return t3.forEach((function(e10) {
        null != n2[e10] && (r2[e10] = n2[e10]);
      })), r2;
    }
    return n2;
  }
}
var Xa = Object.freeze({ __proto__: null, css: function(e9, t3) {
  return null != e9 && null != t3 || "object" == typeof e9 && !Array.isArray(e9) ? Bi(this, (function(n2, r2) {
    I(n2) && Wa(n2, e9, t3, r2);
  })) : 0 !== this.length ? Qa(this[0], e9) : void 0;
} });
var $a = /%20/g;
var za = /\r?\n/g;
var Ja = Object.freeze({ __proto__: null, serialize: function() {
  var e9 = this.serializeArray().map((function(e10) {
    return "".concat(encodeURIComponent(e10.name), "=").concat(encodeURIComponent(e10.value));
  }));
  return e9.join("&").replace($a, "+");
}, serializeArray: function() {
  var e9 = this;
  return this.map((function(t3, n2) {
    var r2 = e9._make(n2);
    return I(n2) && "form" === n2.name ? r2.find("input,select,textarea,keygen").toArray() : r2.filter("input,select,textarea,keygen").toArray();
  })).filter('[name!=""]:enabled:not(:submit, :button, :image, :reset, :file):matches([checked], :not(:checkbox, :radio))').map((function(t3, n2) {
    var r2, i2 = e9._make(n2), s2 = i2.attr("name"), a2 = null !== (r2 = i2.val()) && void 0 !== r2 ? r2 : "";
    return Array.isArray(a2) ? a2.map((function(e10) {
      return { name: s2, value: e10.replace(za, "\r\n") };
    })) : { name: s2, value: a2.replace(za, "\r\n") };
  })).toArray();
} });
var Za = function(e9, t3, n2) {
  if (this.length = 0, this.options = n2, this._root = t3, e9) {
    for (var r2 = 0; r2 < e9.length; r2++) this[r2] = e9[r2];
    this.length = e9.length;
  }
};
Za.prototype.cheerio = "[cheerio object]", Za.prototype.splice = Array.prototype.splice, Za.prototype[Symbol.iterator] = Array.prototype[Symbol.iterator], Object.assign(Za.prototype, ts, wa, Va, Xa, Ja);
var eo;
var to = (eo = function(e9, t3) {
  return eo = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(e10, t4) {
    e10.__proto__ = t4;
  } || function(e10, t4) {
    for (var n2 in t4) Object.prototype.hasOwnProperty.call(t4, n2) && (e10[n2] = t4[n2]);
  }, eo(e9, t3);
}, function(e9, t3) {
  if ("function" != typeof t3 && null !== t3) throw new TypeError("Class extends value " + String(t3) + " is not a constructor or null");
  function n2() {
    this.constructor = e9;
  }
  eo(e9, t3), e9.prototype = null === t3 ? Object.create(t3) : (n2.prototype = t3.prototype, new n2());
});
var no = function() {
  return no = Object.assign || function(e9) {
    for (var t3, n2 = 1, r2 = arguments.length; n2 < r2; n2++) for (var i2 in t3 = arguments[n2]) Object.prototype.hasOwnProperty.call(t3, i2) && (e9[i2] = t3[i2]);
    return e9;
  }, no.apply(this, arguments);
};
var ro = /* @__PURE__ */ new Set([65534, 65535, 131070, 131071, 196606, 196607, 262142, 262143, 327678, 327679, 393214, 393215, 458750, 458751, 524286, 524287, 589822, 589823, 655358, 655359, 720894, 720895, 786430, 786431, 851966, 851967, 917502, 917503, 983038, 983039, 1048574, 1048575, 1114110, 1114111]);
var io;
!(function(e9) {
  e9[e9.EOF = -1] = "EOF", e9[e9.NULL = 0] = "NULL", e9[e9.TABULATION = 9] = "TABULATION", e9[e9.CARRIAGE_RETURN = 13] = "CARRIAGE_RETURN", e9[e9.LINE_FEED = 10] = "LINE_FEED", e9[e9.FORM_FEED = 12] = "FORM_FEED", e9[e9.SPACE = 32] = "SPACE", e9[e9.EXCLAMATION_MARK = 33] = "EXCLAMATION_MARK", e9[e9.QUOTATION_MARK = 34] = "QUOTATION_MARK", e9[e9.NUMBER_SIGN = 35] = "NUMBER_SIGN", e9[e9.AMPERSAND = 38] = "AMPERSAND", e9[e9.APOSTROPHE = 39] = "APOSTROPHE", e9[e9.HYPHEN_MINUS = 45] = "HYPHEN_MINUS", e9[e9.SOLIDUS = 47] = "SOLIDUS", e9[e9.DIGIT_0 = 48] = "DIGIT_0", e9[e9.DIGIT_9 = 57] = "DIGIT_9", e9[e9.SEMICOLON = 59] = "SEMICOLON", e9[e9.LESS_THAN_SIGN = 60] = "LESS_THAN_SIGN", e9[e9.EQUALS_SIGN = 61] = "EQUALS_SIGN", e9[e9.GREATER_THAN_SIGN = 62] = "GREATER_THAN_SIGN", e9[e9.QUESTION_MARK = 63] = "QUESTION_MARK", e9[e9.LATIN_CAPITAL_A = 65] = "LATIN_CAPITAL_A", e9[e9.LATIN_CAPITAL_F = 70] = "LATIN_CAPITAL_F", e9[e9.LATIN_CAPITAL_X = 88] = "LATIN_CAPITAL_X", e9[e9.LATIN_CAPITAL_Z = 90] = "LATIN_CAPITAL_Z", e9[e9.RIGHT_SQUARE_BRACKET = 93] = "RIGHT_SQUARE_BRACKET", e9[e9.GRAVE_ACCENT = 96] = "GRAVE_ACCENT", e9[e9.LATIN_SMALL_A = 97] = "LATIN_SMALL_A", e9[e9.LATIN_SMALL_F = 102] = "LATIN_SMALL_F", e9[e9.LATIN_SMALL_X = 120] = "LATIN_SMALL_X", e9[e9.LATIN_SMALL_Z = 122] = "LATIN_SMALL_Z", e9[e9.REPLACEMENT_CHARACTER = 65533] = "REPLACEMENT_CHARACTER";
})(io = io || (io = {}));
var so = "--";
var ao = "[CDATA[";
var oo = "doctype";
var co = "script";
var lo = "public";
var ho = "system";
function uo(e9) {
  return e9 >= 55296 && e9 <= 57343;
}
function po(e9) {
  return 32 !== e9 && 10 !== e9 && 13 !== e9 && 9 !== e9 && 12 !== e9 && e9 >= 1 && e9 <= 31 || e9 >= 127 && e9 <= 159;
}
function fo(e9) {
  return e9 >= 64976 && e9 <= 65007 || ro.has(e9);
}
var Eo;
!(function(e9) {
  e9.controlCharacterInInputStream = "control-character-in-input-stream", e9.noncharacterInInputStream = "noncharacter-in-input-stream", e9.surrogateInInputStream = "surrogate-in-input-stream", e9.nonVoidHtmlElementStartTagWithTrailingSolidus = "non-void-html-element-start-tag-with-trailing-solidus", e9.endTagWithAttributes = "end-tag-with-attributes", e9.endTagWithTrailingSolidus = "end-tag-with-trailing-solidus", e9.unexpectedSolidusInTag = "unexpected-solidus-in-tag", e9.unexpectedNullCharacter = "unexpected-null-character", e9.unexpectedQuestionMarkInsteadOfTagName = "unexpected-question-mark-instead-of-tag-name", e9.invalidFirstCharacterOfTagName = "invalid-first-character-of-tag-name", e9.unexpectedEqualsSignBeforeAttributeName = "unexpected-equals-sign-before-attribute-name", e9.missingEndTagName = "missing-end-tag-name", e9.unexpectedCharacterInAttributeName = "unexpected-character-in-attribute-name", e9.unknownNamedCharacterReference = "unknown-named-character-reference", e9.missingSemicolonAfterCharacterReference = "missing-semicolon-after-character-reference", e9.unexpectedCharacterAfterDoctypeSystemIdentifier = "unexpected-character-after-doctype-system-identifier", e9.unexpectedCharacterInUnquotedAttributeValue = "unexpected-character-in-unquoted-attribute-value", e9.eofBeforeTagName = "eof-before-tag-name", e9.eofInTag = "eof-in-tag", e9.missingAttributeValue = "missing-attribute-value", e9.missingWhitespaceBetweenAttributes = "missing-whitespace-between-attributes", e9.missingWhitespaceAfterDoctypePublicKeyword = "missing-whitespace-after-doctype-public-keyword", e9.missingWhitespaceBetweenDoctypePublicAndSystemIdentifiers = "missing-whitespace-between-doctype-public-and-system-identifiers", e9.missingWhitespaceAfterDoctypeSystemKeyword = "missing-whitespace-after-doctype-system-keyword", e9.missingQuoteBeforeDoctypePublicIdentifier = "missing-quote-before-doctype-public-identifier", e9.missingQuoteBeforeDoctypeSystemIdentifier = "missing-quote-before-doctype-system-identifier", e9.missingDoctypePublicIdentifier = "missing-doctype-public-identifier", e9.missingDoctypeSystemIdentifier = "missing-doctype-system-identifier", e9.abruptDoctypePublicIdentifier = "abrupt-doctype-public-identifier", e9.abruptDoctypeSystemIdentifier = "abrupt-doctype-system-identifier", e9.cdataInHtmlContent = "cdata-in-html-content", e9.incorrectlyOpenedComment = "incorrectly-opened-comment", e9.eofInScriptHtmlCommentLikeText = "eof-in-script-html-comment-like-text", e9.eofInDoctype = "eof-in-doctype", e9.nestedComment = "nested-comment", e9.abruptClosingOfEmptyComment = "abrupt-closing-of-empty-comment", e9.eofInComment = "eof-in-comment", e9.incorrectlyClosedComment = "incorrectly-closed-comment", e9.eofInCdata = "eof-in-cdata", e9.absenceOfDigitsInNumericCharacterReference = "absence-of-digits-in-numeric-character-reference", e9.nullCharacterReference = "null-character-reference", e9.surrogateCharacterReference = "surrogate-character-reference", e9.characterReferenceOutsideUnicodeRange = "character-reference-outside-unicode-range", e9.controlCharacterReference = "control-character-reference", e9.noncharacterCharacterReference = "noncharacter-character-reference", e9.missingWhitespaceBeforeDoctypeName = "missing-whitespace-before-doctype-name", e9.missingDoctypeName = "missing-doctype-name", e9.invalidCharacterSequenceAfterDoctypeName = "invalid-character-sequence-after-doctype-name", e9.duplicateAttribute = "duplicate-attribute", e9.nonConformingDoctype = "non-conforming-doctype", e9.missingDoctype = "missing-doctype", e9.misplacedDoctype = "misplaced-doctype", e9.endTagWithoutMatchingOpenElement = "end-tag-without-matching-open-element", e9.closingOfElementWithOpenChildElements = "closing-of-element-with-open-child-elements", e9.disallowedContentInNoscriptInHead = "disallowed-content-in-noscript-in-head", e9.openElementsLeftAfterEof = "open-elements-left-after-eof", e9.abandonedHeadElementChild = "abandoned-head-element-child", e9.misplacedStartTagForHeadElement = "misplaced-start-tag-for-head-element", e9.nestedNoscriptInHead = "nested-noscript-in-head", e9.eofInElementThatCanContainOnlyText = "eof-in-element-that-can-contain-only-text";
})(Eo = Eo || (Eo = {}));
var mo = class {
  constructor(e9) {
    this.handler = e9, this.html = "", this.pos = -1, this.lastGapPos = -2, this.gapStack = [], this.skipNextNewLine = false, this.lastChunkWritten = false, this.endOfChunkHit = false, this.bufferWaterline = 65536, this.isEol = false, this.lineStartPos = 0, this.droppedBufferSize = 0, this.line = 1, this.lastErrOffset = -1;
  }
  get col() {
    return this.pos - this.lineStartPos + Number(this.lastGapPos !== this.pos);
  }
  get offset() {
    return this.droppedBufferSize + this.pos;
  }
  getError(e9) {
    const { line: t3, col: n2, offset: r2 } = this;
    return { code: e9, startLine: t3, endLine: t3, startCol: n2, endCol: n2, startOffset: r2, endOffset: r2 };
  }
  _err(e9) {
    this.handler.onParseError && this.lastErrOffset !== this.offset && (this.lastErrOffset = this.offset, this.handler.onParseError(this.getError(e9)));
  }
  _addGap() {
    this.gapStack.push(this.lastGapPos), this.lastGapPos = this.pos;
  }
  _processSurrogate(e9) {
    if (this.pos !== this.html.length - 1) {
      const t3 = this.html.charCodeAt(this.pos + 1);
      if ((function(e10) {
        return e10 >= 56320 && e10 <= 57343;
      })(t3)) return this.pos++, this._addGap(), 1024 * (e9 - 55296) + 9216 + t3;
    } else if (!this.lastChunkWritten) return this.endOfChunkHit = true, io.EOF;
    return this._err(Eo.surrogateInInputStream), e9;
  }
  willDropParsedChunk() {
    return this.pos > this.bufferWaterline;
  }
  dropParsedChunk() {
    this.willDropParsedChunk() && (this.html = this.html.substring(this.pos), this.lineStartPos -= this.pos, this.droppedBufferSize += this.pos, this.pos = 0, this.lastGapPos = -2, this.gapStack.length = 0);
  }
  write(e9, t3) {
    this.html.length > 0 ? this.html += e9 : this.html = e9, this.endOfChunkHit = false, this.lastChunkWritten = t3;
  }
  insertHtmlAtCurrentPos(e9) {
    this.html = this.html.substring(0, this.pos + 1) + e9 + this.html.substring(this.pos + 1), this.endOfChunkHit = false;
  }
  startsWith(e9, t3) {
    if (this.pos + e9.length > this.html.length) return this.endOfChunkHit = !this.lastChunkWritten, false;
    if (t3) return this.html.startsWith(e9, this.pos);
    for (let t4 = 0; t4 < e9.length; t4++) {
      if ((32 | this.html.charCodeAt(this.pos + t4)) !== e9.charCodeAt(t4)) return false;
    }
    return true;
  }
  peek(e9) {
    const t3 = this.pos + e9;
    return t3 >= this.html.length ? (this.endOfChunkHit = !this.lastChunkWritten, io.EOF) : this.html.charCodeAt(t3);
  }
  advance() {
    if (this.pos++, this.isEol && (this.isEol = false, this.line++, this.lineStartPos = this.pos), this.pos >= this.html.length) return this.endOfChunkHit = !this.lastChunkWritten, io.EOF;
    let e9 = this.html.charCodeAt(this.pos);
    if (e9 === io.CARRIAGE_RETURN) return this.isEol = true, this.skipNextNewLine = true, io.LINE_FEED;
    if (e9 === io.LINE_FEED && (this.isEol = true, this.skipNextNewLine)) return this.line--, this.skipNextNewLine = false, this._addGap(), this.advance();
    this.skipNextNewLine = false, uo(e9) && (e9 = this._processSurrogate(e9));
    return null === this.handler.onParseError || e9 > 31 && e9 < 127 || e9 === io.LINE_FEED || e9 === io.CARRIAGE_RETURN || e9 > 159 && e9 < 64976 || this._checkForProblematicCharacters(e9), e9;
  }
  _checkForProblematicCharacters(e9) {
    po(e9) ? this._err(Eo.controlCharacterInInputStream) : fo(e9) && this._err(Eo.noncharacterInInputStream);
  }
  retreat(e9) {
    for (this.pos -= e9; this.pos < this.lastGapPos; ) this.lastGapPos = this.gapStack.pop(), this.pos--;
    this.isEol = false;
  }
};
var To;
function _o(e9, t3) {
  for (let n2 = e9.attrs.length - 1; n2 >= 0; n2--) if (e9.attrs[n2].name === t3) return e9.attrs[n2].value;
  return null;
}
!(function(e9) {
  e9[e9.CHARACTER = 0] = "CHARACTER", e9[e9.NULL_CHARACTER = 1] = "NULL_CHARACTER", e9[e9.WHITESPACE_CHARACTER = 2] = "WHITESPACE_CHARACTER", e9[e9.START_TAG = 3] = "START_TAG", e9[e9.END_TAG = 4] = "END_TAG", e9[e9.COMMENT = 5] = "COMMENT", e9[e9.DOCTYPE = 6] = "DOCTYPE", e9[e9.EOF = 7] = "EOF", e9[e9.HIBERNATION = 8] = "HIBERNATION";
})(To = To || (To = {}));
var Ao = Ke((function(e9, t3) {
  Object.defineProperty(t3, "__esModule", { value: true }), t3.default = new Uint16Array('\u1D41<\xD5\u0131\u028A\u049D\u057B\u05D0\u0675\u06DE\u07A2\u07D6\u080F\u0A4A\u0A91\u0DA1\u0E6D\u0F09\u0F26\u10CA\u1228\u12E1\u1415\u149D\u14C3\u14DF\u1525\0\0\0\0\0\0\u156B\u16CD\u198D\u1C12\u1DDD\u1F7E\u2060\u21B0\u228D\u23C0\u23FB\u2442\u2824\u2912\u2D08\u2E48\u2FCE\u3016\u32BA\u3639\u37AC\u38FE\u3A28\u3A71\u3AE0\u3B2E\u0800EMabcfglmnoprstu\\bfms\x7F\x84\x8B\x90\x95\x98\xA6\xB3\xB9\xC8\xCFlig\u803B\xC6\u40C6P\u803B&\u4026cute\u803B\xC1\u40C1reve;\u4102\u0100iyx}rc\u803B\xC2\u40C2;\u4410r;\uC000\u{1D504}rave\u803B\xC0\u40C0pha;\u4391acr;\u4100d;\u6A53\u0100gp\x9D\xA1on;\u4104f;\uC000\u{1D538}plyFunction;\u6061ing\u803B\xC5\u40C5\u0100cs\xBE\xC3r;\uC000\u{1D49C}ign;\u6254ilde\u803B\xC3\u40C3ml\u803B\xC4\u40C4\u0400aceforsu\xE5\xFB\xFE\u0117\u011C\u0122\u0127\u012A\u0100cr\xEA\xF2kslash;\u6216\u0176\xF6\xF8;\u6AE7ed;\u6306y;\u4411\u0180crt\u0105\u010B\u0114ause;\u6235noullis;\u612Ca;\u4392r;\uC000\u{1D505}pf;\uC000\u{1D539}eve;\u42D8c\xF2\u0113mpeq;\u624E\u0700HOacdefhilorsu\u014D\u0151\u0156\u0180\u019E\u01A2\u01B5\u01B7\u01BA\u01DC\u0215\u0273\u0278\u027Ecy;\u4427PY\u803B\xA9\u40A9\u0180cpy\u015D\u0162\u017Aute;\u4106\u0100;i\u0167\u0168\u62D2talDifferentialD;\u6145leys;\u612D\u0200aeio\u0189\u018E\u0194\u0198ron;\u410Cdil\u803B\xC7\u40C7rc;\u4108nint;\u6230ot;\u410A\u0100dn\u01A7\u01ADilla;\u40B8terDot;\u40B7\xF2\u017Fi;\u43A7rcle\u0200DMPT\u01C7\u01CB\u01D1\u01D6ot;\u6299inus;\u6296lus;\u6295imes;\u6297o\u0100cs\u01E2\u01F8kwiseContourIntegral;\u6232eCurly\u0100DQ\u0203\u020FoubleQuote;\u601Duote;\u6019\u0200lnpu\u021E\u0228\u0247\u0255on\u0100;e\u0225\u0226\u6237;\u6A74\u0180git\u022F\u0236\u023Aruent;\u6261nt;\u622FourIntegral;\u622E\u0100fr\u024C\u024E;\u6102oduct;\u6210nterClockwiseContourIntegral;\u6233oss;\u6A2Fcr;\uC000\u{1D49E}p\u0100;C\u0284\u0285\u62D3ap;\u624D\u0580DJSZacefios\u02A0\u02AC\u02B0\u02B4\u02B8\u02CB\u02D7\u02E1\u02E6\u0333\u048D\u0100;o\u0179\u02A5trahd;\u6911cy;\u4402cy;\u4405cy;\u440F\u0180grs\u02BF\u02C4\u02C7ger;\u6021r;\u61A1hv;\u6AE4\u0100ay\u02D0\u02D5ron;\u410E;\u4414l\u0100;t\u02DD\u02DE\u6207a;\u4394r;\uC000\u{1D507}\u0100af\u02EB\u0327\u0100cm\u02F0\u0322ritical\u0200ADGT\u0300\u0306\u0316\u031Ccute;\u40B4o\u0174\u030B\u030D;\u42D9bleAcute;\u42DDrave;\u4060ilde;\u42DCond;\u62C4ferentialD;\u6146\u0470\u033D\0\0\0\u0342\u0354\0\u0405f;\uC000\u{1D53B}\u0180;DE\u0348\u0349\u034D\u40A8ot;\u60DCqual;\u6250ble\u0300CDLRUV\u0363\u0372\u0382\u03CF\u03E2\u03F8ontourIntegra\xEC\u0239o\u0274\u0379\0\0\u037B\xBB\u0349nArrow;\u61D3\u0100eo\u0387\u03A4ft\u0180ART\u0390\u0396\u03A1rrow;\u61D0ightArrow;\u61D4e\xE5\u02CAng\u0100LR\u03AB\u03C4eft\u0100AR\u03B3\u03B9rrow;\u67F8ightArrow;\u67FAightArrow;\u67F9ight\u0100AT\u03D8\u03DErrow;\u61D2ee;\u62A8p\u0241\u03E9\0\0\u03EFrrow;\u61D1ownArrow;\u61D5erticalBar;\u6225n\u0300ABLRTa\u0412\u042A\u0430\u045E\u047F\u037Crrow\u0180;BU\u041D\u041E\u0422\u6193ar;\u6913pArrow;\u61F5reve;\u4311eft\u02D2\u043A\0\u0446\0\u0450ightVector;\u6950eeVector;\u695Eector\u0100;B\u0459\u045A\u61BDar;\u6956ight\u01D4\u0467\0\u0471eeVector;\u695Fector\u0100;B\u047A\u047B\u61C1ar;\u6957ee\u0100;A\u0486\u0487\u62A4rrow;\u61A7\u0100ct\u0492\u0497r;\uC000\u{1D49F}rok;\u4110\u0800NTacdfglmopqstux\u04BD\u04C0\u04C4\u04CB\u04DE\u04E2\u04E7\u04EE\u04F5\u0521\u052F\u0536\u0552\u055D\u0560\u0565G;\u414AH\u803B\xD0\u40D0cute\u803B\xC9\u40C9\u0180aiy\u04D2\u04D7\u04DCron;\u411Arc\u803B\xCA\u40CA;\u442Dot;\u4116r;\uC000\u{1D508}rave\u803B\xC8\u40C8ement;\u6208\u0100ap\u04FA\u04FEcr;\u4112ty\u0253\u0506\0\0\u0512mallSquare;\u65FBerySmallSquare;\u65AB\u0100gp\u0526\u052Aon;\u4118f;\uC000\u{1D53C}silon;\u4395u\u0100ai\u053C\u0549l\u0100;T\u0542\u0543\u6A75ilde;\u6242librium;\u61CC\u0100ci\u0557\u055Ar;\u6130m;\u6A73a;\u4397ml\u803B\xCB\u40CB\u0100ip\u056A\u056Fsts;\u6203onentialE;\u6147\u0280cfios\u0585\u0588\u058D\u05B2\u05CCy;\u4424r;\uC000\u{1D509}lled\u0253\u0597\0\0\u05A3mallSquare;\u65FCerySmallSquare;\u65AA\u0370\u05BA\0\u05BF\0\0\u05C4f;\uC000\u{1D53D}All;\u6200riertrf;\u6131c\xF2\u05CB\u0600JTabcdfgorst\u05E8\u05EC\u05EF\u05FA\u0600\u0612\u0616\u061B\u061D\u0623\u066C\u0672cy;\u4403\u803B>\u403Emma\u0100;d\u05F7\u05F8\u4393;\u43DCreve;\u411E\u0180eiy\u0607\u060C\u0610dil;\u4122rc;\u411C;\u4413ot;\u4120r;\uC000\u{1D50A};\u62D9pf;\uC000\u{1D53E}eater\u0300EFGLST\u0635\u0644\u064E\u0656\u065B\u0666qual\u0100;L\u063E\u063F\u6265ess;\u62DBullEqual;\u6267reater;\u6AA2ess;\u6277lantEqual;\u6A7Eilde;\u6273cr;\uC000\u{1D4A2};\u626B\u0400Aacfiosu\u0685\u068B\u0696\u069B\u069E\u06AA\u06BE\u06CARDcy;\u442A\u0100ct\u0690\u0694ek;\u42C7;\u405Eirc;\u4124r;\u610ClbertSpace;\u610B\u01F0\u06AF\0\u06B2f;\u610DizontalLine;\u6500\u0100ct\u06C3\u06C5\xF2\u06A9rok;\u4126mp\u0144\u06D0\u06D8ownHum\xF0\u012Fqual;\u624F\u0700EJOacdfgmnostu\u06FA\u06FE\u0703\u0707\u070E\u071A\u071E\u0721\u0728\u0744\u0778\u078B\u078F\u0795cy;\u4415lig;\u4132cy;\u4401cute\u803B\xCD\u40CD\u0100iy\u0713\u0718rc\u803B\xCE\u40CE;\u4418ot;\u4130r;\u6111rave\u803B\xCC\u40CC\u0180;ap\u0720\u072F\u073F\u0100cg\u0734\u0737r;\u412AinaryI;\u6148lie\xF3\u03DD\u01F4\u0749\0\u0762\u0100;e\u074D\u074E\u622C\u0100gr\u0753\u0758ral;\u622Bsection;\u62C2isible\u0100CT\u076C\u0772omma;\u6063imes;\u6062\u0180gpt\u077F\u0783\u0788on;\u412Ef;\uC000\u{1D540}a;\u4399cr;\u6110ilde;\u4128\u01EB\u079A\0\u079Ecy;\u4406l\u803B\xCF\u40CF\u0280cfosu\u07AC\u07B7\u07BC\u07C2\u07D0\u0100iy\u07B1\u07B5rc;\u4134;\u4419r;\uC000\u{1D50D}pf;\uC000\u{1D541}\u01E3\u07C7\0\u07CCr;\uC000\u{1D4A5}rcy;\u4408kcy;\u4404\u0380HJacfos\u07E4\u07E8\u07EC\u07F1\u07FD\u0802\u0808cy;\u4425cy;\u440Cppa;\u439A\u0100ey\u07F6\u07FBdil;\u4136;\u441Ar;\uC000\u{1D50E}pf;\uC000\u{1D542}cr;\uC000\u{1D4A6}\u0580JTaceflmost\u0825\u0829\u082C\u0850\u0863\u09B3\u09B8\u09C7\u09CD\u0A37\u0A47cy;\u4409\u803B<\u403C\u0280cmnpr\u0837\u083C\u0841\u0844\u084Dute;\u4139bda;\u439Bg;\u67EAlacetrf;\u6112r;\u619E\u0180aey\u0857\u085C\u0861ron;\u413Ddil;\u413B;\u441B\u0100fs\u0868\u0970t\u0500ACDFRTUVar\u087E\u08A9\u08B1\u08E0\u08E6\u08FC\u092F\u095B\u0390\u096A\u0100nr\u0883\u088FgleBracket;\u67E8row\u0180;BR\u0899\u089A\u089E\u6190ar;\u61E4ightArrow;\u61C6eiling;\u6308o\u01F5\u08B7\0\u08C3bleBracket;\u67E6n\u01D4\u08C8\0\u08D2eeVector;\u6961ector\u0100;B\u08DB\u08DC\u61C3ar;\u6959loor;\u630Aight\u0100AV\u08EF\u08F5rrow;\u6194ector;\u694E\u0100er\u0901\u0917e\u0180;AV\u0909\u090A\u0910\u62A3rrow;\u61A4ector;\u695Aiangle\u0180;BE\u0924\u0925\u0929\u62B2ar;\u69CFqual;\u62B4p\u0180DTV\u0937\u0942\u094CownVector;\u6951eeVector;\u6960ector\u0100;B\u0956\u0957\u61BFar;\u6958ector\u0100;B\u0965\u0966\u61BCar;\u6952ight\xE1\u039Cs\u0300EFGLST\u097E\u098B\u0995\u099D\u09A2\u09ADqualGreater;\u62DAullEqual;\u6266reater;\u6276ess;\u6AA1lantEqual;\u6A7Dilde;\u6272r;\uC000\u{1D50F}\u0100;e\u09BD\u09BE\u62D8ftarrow;\u61DAidot;\u413F\u0180npw\u09D4\u0A16\u0A1Bg\u0200LRlr\u09DE\u09F7\u0A02\u0A10eft\u0100AR\u09E6\u09ECrrow;\u67F5ightArrow;\u67F7ightArrow;\u67F6eft\u0100ar\u03B3\u0A0Aight\xE1\u03BFight\xE1\u03CAf;\uC000\u{1D543}er\u0100LR\u0A22\u0A2CeftArrow;\u6199ightArrow;\u6198\u0180cht\u0A3E\u0A40\u0A42\xF2\u084C;\u61B0rok;\u4141;\u626A\u0400acefiosu\u0A5A\u0A5D\u0A60\u0A77\u0A7C\u0A85\u0A8B\u0A8Ep;\u6905y;\u441C\u0100dl\u0A65\u0A6FiumSpace;\u605Flintrf;\u6133r;\uC000\u{1D510}nusPlus;\u6213pf;\uC000\u{1D544}c\xF2\u0A76;\u439C\u0480Jacefostu\u0AA3\u0AA7\u0AAD\u0AC0\u0B14\u0B19\u0D91\u0D97\u0D9Ecy;\u440Acute;\u4143\u0180aey\u0AB4\u0AB9\u0ABEron;\u4147dil;\u4145;\u441D\u0180gsw\u0AC7\u0AF0\u0B0Eative\u0180MTV\u0AD3\u0ADF\u0AE8ediumSpace;\u600Bhi\u0100cn\u0AE6\u0AD8\xEB\u0AD9eryThi\xEE\u0AD9ted\u0100GL\u0AF8\u0B06reaterGreate\xF2\u0673essLes\xF3\u0A48Line;\u400Ar;\uC000\u{1D511}\u0200Bnpt\u0B22\u0B28\u0B37\u0B3Areak;\u6060BreakingSpace;\u40A0f;\u6115\u0680;CDEGHLNPRSTV\u0B55\u0B56\u0B6A\u0B7C\u0BA1\u0BEB\u0C04\u0C5E\u0C84\u0CA6\u0CD8\u0D61\u0D85\u6AEC\u0100ou\u0B5B\u0B64ngruent;\u6262pCap;\u626DoubleVerticalBar;\u6226\u0180lqx\u0B83\u0B8A\u0B9Bement;\u6209ual\u0100;T\u0B92\u0B93\u6260ilde;\uC000\u2242\u0338ists;\u6204reater\u0380;EFGLST\u0BB6\u0BB7\u0BBD\u0BC9\u0BD3\u0BD8\u0BE5\u626Fqual;\u6271ullEqual;\uC000\u2267\u0338reater;\uC000\u226B\u0338ess;\u6279lantEqual;\uC000\u2A7E\u0338ilde;\u6275ump\u0144\u0BF2\u0BFDownHump;\uC000\u224E\u0338qual;\uC000\u224F\u0338e\u0100fs\u0C0A\u0C27tTriangle\u0180;BE\u0C1A\u0C1B\u0C21\u62EAar;\uC000\u29CF\u0338qual;\u62ECs\u0300;EGLST\u0C35\u0C36\u0C3C\u0C44\u0C4B\u0C58\u626Equal;\u6270reater;\u6278ess;\uC000\u226A\u0338lantEqual;\uC000\u2A7D\u0338ilde;\u6274ested\u0100GL\u0C68\u0C79reaterGreater;\uC000\u2AA2\u0338essLess;\uC000\u2AA1\u0338recedes\u0180;ES\u0C92\u0C93\u0C9B\u6280qual;\uC000\u2AAF\u0338lantEqual;\u62E0\u0100ei\u0CAB\u0CB9verseElement;\u620CghtTriangle\u0180;BE\u0CCB\u0CCC\u0CD2\u62EBar;\uC000\u29D0\u0338qual;\u62ED\u0100qu\u0CDD\u0D0CuareSu\u0100bp\u0CE8\u0CF9set\u0100;E\u0CF0\u0CF3\uC000\u228F\u0338qual;\u62E2erset\u0100;E\u0D03\u0D06\uC000\u2290\u0338qual;\u62E3\u0180bcp\u0D13\u0D24\u0D4Eset\u0100;E\u0D1B\u0D1E\uC000\u2282\u20D2qual;\u6288ceeds\u0200;EST\u0D32\u0D33\u0D3B\u0D46\u6281qual;\uC000\u2AB0\u0338lantEqual;\u62E1ilde;\uC000\u227F\u0338erset\u0100;E\u0D58\u0D5B\uC000\u2283\u20D2qual;\u6289ilde\u0200;EFT\u0D6E\u0D6F\u0D75\u0D7F\u6241qual;\u6244ullEqual;\u6247ilde;\u6249erticalBar;\u6224cr;\uC000\u{1D4A9}ilde\u803B\xD1\u40D1;\u439D\u0700Eacdfgmoprstuv\u0DBD\u0DC2\u0DC9\u0DD5\u0DDB\u0DE0\u0DE7\u0DFC\u0E02\u0E20\u0E22\u0E32\u0E3F\u0E44lig;\u4152cute\u803B\xD3\u40D3\u0100iy\u0DCE\u0DD3rc\u803B\xD4\u40D4;\u441Eblac;\u4150r;\uC000\u{1D512}rave\u803B\xD2\u40D2\u0180aei\u0DEE\u0DF2\u0DF6cr;\u414Cga;\u43A9cron;\u439Fpf;\uC000\u{1D546}enCurly\u0100DQ\u0E0E\u0E1AoubleQuote;\u601Cuote;\u6018;\u6A54\u0100cl\u0E27\u0E2Cr;\uC000\u{1D4AA}ash\u803B\xD8\u40D8i\u016C\u0E37\u0E3Cde\u803B\xD5\u40D5es;\u6A37ml\u803B\xD6\u40D6er\u0100BP\u0E4B\u0E60\u0100ar\u0E50\u0E53r;\u603Eac\u0100ek\u0E5A\u0E5C;\u63DEet;\u63B4arenthesis;\u63DC\u0480acfhilors\u0E7F\u0E87\u0E8A\u0E8F\u0E92\u0E94\u0E9D\u0EB0\u0EFCrtialD;\u6202y;\u441Fr;\uC000\u{1D513}i;\u43A6;\u43A0usMinus;\u40B1\u0100ip\u0EA2\u0EADncareplan\xE5\u069Df;\u6119\u0200;eio\u0EB9\u0EBA\u0EE0\u0EE4\u6ABBcedes\u0200;EST\u0EC8\u0EC9\u0ECF\u0EDA\u627Aqual;\u6AAFlantEqual;\u627Cilde;\u627Eme;\u6033\u0100dp\u0EE9\u0EEEuct;\u620Fortion\u0100;a\u0225\u0EF9l;\u621D\u0100ci\u0F01\u0F06r;\uC000\u{1D4AB};\u43A8\u0200Ufos\u0F11\u0F16\u0F1B\u0F1FOT\u803B"\u4022r;\uC000\u{1D514}pf;\u611Acr;\uC000\u{1D4AC}\u0600BEacefhiorsu\u0F3E\u0F43\u0F47\u0F60\u0F73\u0FA7\u0FAA\u0FAD\u1096\u10A9\u10B4\u10BEarr;\u6910G\u803B\xAE\u40AE\u0180cnr\u0F4E\u0F53\u0F56ute;\u4154g;\u67EBr\u0100;t\u0F5C\u0F5D\u61A0l;\u6916\u0180aey\u0F67\u0F6C\u0F71ron;\u4158dil;\u4156;\u4420\u0100;v\u0F78\u0F79\u611Cerse\u0100EU\u0F82\u0F99\u0100lq\u0F87\u0F8Eement;\u620Builibrium;\u61CBpEquilibrium;\u696Fr\xBB\u0F79o;\u43A1ght\u0400ACDFTUVa\u0FC1\u0FEB\u0FF3\u1022\u1028\u105B\u1087\u03D8\u0100nr\u0FC6\u0FD2gleBracket;\u67E9row\u0180;BL\u0FDC\u0FDD\u0FE1\u6192ar;\u61E5eftArrow;\u61C4eiling;\u6309o\u01F5\u0FF9\0\u1005bleBracket;\u67E7n\u01D4\u100A\0\u1014eeVector;\u695Dector\u0100;B\u101D\u101E\u61C2ar;\u6955loor;\u630B\u0100er\u102D\u1043e\u0180;AV\u1035\u1036\u103C\u62A2rrow;\u61A6ector;\u695Biangle\u0180;BE\u1050\u1051\u1055\u62B3ar;\u69D0qual;\u62B5p\u0180DTV\u1063\u106E\u1078ownVector;\u694FeeVector;\u695Cector\u0100;B\u1082\u1083\u61BEar;\u6954ector\u0100;B\u1091\u1092\u61C0ar;\u6953\u0100pu\u109B\u109Ef;\u611DndImplies;\u6970ightarrow;\u61DB\u0100ch\u10B9\u10BCr;\u611B;\u61B1leDelayed;\u69F4\u0680HOacfhimoqstu\u10E4\u10F1\u10F7\u10FD\u1119\u111E\u1151\u1156\u1161\u1167\u11B5\u11BB\u11BF\u0100Cc\u10E9\u10EEHcy;\u4429y;\u4428FTcy;\u442Ccute;\u415A\u0280;aeiy\u1108\u1109\u110E\u1113\u1117\u6ABCron;\u4160dil;\u415Erc;\u415C;\u4421r;\uC000\u{1D516}ort\u0200DLRU\u112A\u1134\u113E\u1149ownArrow\xBB\u041EeftArrow\xBB\u089AightArrow\xBB\u0FDDpArrow;\u6191gma;\u43A3allCircle;\u6218pf;\uC000\u{1D54A}\u0272\u116D\0\0\u1170t;\u621Aare\u0200;ISU\u117B\u117C\u1189\u11AF\u65A1ntersection;\u6293u\u0100bp\u118F\u119Eset\u0100;E\u1197\u1198\u628Fqual;\u6291erset\u0100;E\u11A8\u11A9\u6290qual;\u6292nion;\u6294cr;\uC000\u{1D4AE}ar;\u62C6\u0200bcmp\u11C8\u11DB\u1209\u120B\u0100;s\u11CD\u11CE\u62D0et\u0100;E\u11CD\u11D5qual;\u6286\u0100ch\u11E0\u1205eeds\u0200;EST\u11ED\u11EE\u11F4\u11FF\u627Bqual;\u6AB0lantEqual;\u627Dilde;\u627FTh\xE1\u0F8C;\u6211\u0180;es\u1212\u1213\u1223\u62D1rset\u0100;E\u121C\u121D\u6283qual;\u6287et\xBB\u1213\u0580HRSacfhiors\u123E\u1244\u1249\u1255\u125E\u1271\u1276\u129F\u12C2\u12C8\u12D1ORN\u803B\xDE\u40DEADE;\u6122\u0100Hc\u124E\u1252cy;\u440By;\u4426\u0100bu\u125A\u125C;\u4009;\u43A4\u0180aey\u1265\u126A\u126Fron;\u4164dil;\u4162;\u4422r;\uC000\u{1D517}\u0100ei\u127B\u1289\u01F2\u1280\0\u1287efore;\u6234a;\u4398\u0100cn\u128E\u1298kSpace;\uC000\u205F\u200ASpace;\u6009lde\u0200;EFT\u12AB\u12AC\u12B2\u12BC\u623Cqual;\u6243ullEqual;\u6245ilde;\u6248pf;\uC000\u{1D54B}ipleDot;\u60DB\u0100ct\u12D6\u12DBr;\uC000\u{1D4AF}rok;\u4166\u0AE1\u12F7\u130E\u131A\u1326\0\u132C\u1331\0\0\0\0\0\u1338\u133D\u1377\u1385\0\u13FF\u1404\u140A\u1410\u0100cr\u12FB\u1301ute\u803B\xDA\u40DAr\u0100;o\u1307\u1308\u619Fcir;\u6949r\u01E3\u1313\0\u1316y;\u440Eve;\u416C\u0100iy\u131E\u1323rc\u803B\xDB\u40DB;\u4423blac;\u4170r;\uC000\u{1D518}rave\u803B\xD9\u40D9acr;\u416A\u0100di\u1341\u1369er\u0100BP\u1348\u135D\u0100ar\u134D\u1350r;\u405Fac\u0100ek\u1357\u1359;\u63DFet;\u63B5arenthesis;\u63DDon\u0100;P\u1370\u1371\u62C3lus;\u628E\u0100gp\u137B\u137Fon;\u4172f;\uC000\u{1D54C}\u0400ADETadps\u1395\u13AE\u13B8\u13C4\u03E8\u13D2\u13D7\u13F3rrow\u0180;BD\u1150\u13A0\u13A4ar;\u6912ownArrow;\u61C5ownArrow;\u6195quilibrium;\u696Eee\u0100;A\u13CB\u13CC\u62A5rrow;\u61A5own\xE1\u03F3er\u0100LR\u13DE\u13E8eftArrow;\u6196ightArrow;\u6197i\u0100;l\u13F9\u13FA\u43D2on;\u43A5ing;\u416Ecr;\uC000\u{1D4B0}ilde;\u4168ml\u803B\xDC\u40DC\u0480Dbcdefosv\u1427\u142C\u1430\u1433\u143E\u1485\u148A\u1490\u1496ash;\u62ABar;\u6AEBy;\u4412ash\u0100;l\u143B\u143C\u62A9;\u6AE6\u0100er\u1443\u1445;\u62C1\u0180bty\u144C\u1450\u147Aar;\u6016\u0100;i\u144F\u1455cal\u0200BLST\u1461\u1465\u146A\u1474ar;\u6223ine;\u407Ceparator;\u6758ilde;\u6240ThinSpace;\u600Ar;\uC000\u{1D519}pf;\uC000\u{1D54D}cr;\uC000\u{1D4B1}dash;\u62AA\u0280cefos\u14A7\u14AC\u14B1\u14B6\u14BCirc;\u4174dge;\u62C0r;\uC000\u{1D51A}pf;\uC000\u{1D54E}cr;\uC000\u{1D4B2}\u0200fios\u14CB\u14D0\u14D2\u14D8r;\uC000\u{1D51B};\u439Epf;\uC000\u{1D54F}cr;\uC000\u{1D4B3}\u0480AIUacfosu\u14F1\u14F5\u14F9\u14FD\u1504\u150F\u1514\u151A\u1520cy;\u442Fcy;\u4407cy;\u442Ecute\u803B\xDD\u40DD\u0100iy\u1509\u150Drc;\u4176;\u442Br;\uC000\u{1D51C}pf;\uC000\u{1D550}cr;\uC000\u{1D4B4}ml;\u4178\u0400Hacdefos\u1535\u1539\u153F\u154B\u154F\u155D\u1560\u1564cy;\u4416cute;\u4179\u0100ay\u1544\u1549ron;\u417D;\u4417ot;\u417B\u01F2\u1554\0\u155BoWidt\xE8\u0AD9a;\u4396r;\u6128pf;\u6124cr;\uC000\u{1D4B5}\u0BE1\u1583\u158A\u1590\0\u15B0\u15B6\u15BF\0\0\0\0\u15C6\u15DB\u15EB\u165F\u166D\0\u1695\u169B\u16B2\u16B9\0\u16BEcute\u803B\xE1\u40E1reve;\u4103\u0300;Ediuy\u159C\u159D\u15A1\u15A3\u15A8\u15AD\u623E;\uC000\u223E\u0333;\u623Frc\u803B\xE2\u40E2te\u80BB\xB4\u0306;\u4430lig\u803B\xE6\u40E6\u0100;r\xB2\u15BA;\uC000\u{1D51E}rave\u803B\xE0\u40E0\u0100ep\u15CA\u15D6\u0100fp\u15CF\u15D4sym;\u6135\xE8\u15D3ha;\u43B1\u0100ap\u15DFc\u0100cl\u15E4\u15E7r;\u4101g;\u6A3F\u0264\u15F0\0\0\u160A\u0280;adsv\u15FA\u15FB\u15FF\u1601\u1607\u6227nd;\u6A55;\u6A5Clope;\u6A58;\u6A5A\u0380;elmrsz\u1618\u1619\u161B\u161E\u163F\u164F\u1659\u6220;\u69A4e\xBB\u1619sd\u0100;a\u1625\u1626\u6221\u0461\u1630\u1632\u1634\u1636\u1638\u163A\u163C\u163E;\u69A8;\u69A9;\u69AA;\u69AB;\u69AC;\u69AD;\u69AE;\u69AFt\u0100;v\u1645\u1646\u621Fb\u0100;d\u164C\u164D\u62BE;\u699D\u0100pt\u1654\u1657h;\u6222\xBB\xB9arr;\u637C\u0100gp\u1663\u1667on;\u4105f;\uC000\u{1D552}\u0380;Eaeiop\u12C1\u167B\u167D\u1682\u1684\u1687\u168A;\u6A70cir;\u6A6F;\u624Ad;\u624Bs;\u4027rox\u0100;e\u12C1\u1692\xF1\u1683ing\u803B\xE5\u40E5\u0180cty\u16A1\u16A6\u16A8r;\uC000\u{1D4B6};\u402Amp\u0100;e\u12C1\u16AF\xF1\u0288ilde\u803B\xE3\u40E3ml\u803B\xE4\u40E4\u0100ci\u16C2\u16C8onin\xF4\u0272nt;\u6A11\u0800Nabcdefiklnoprsu\u16ED\u16F1\u1730\u173C\u1743\u1748\u1778\u177D\u17E0\u17E6\u1839\u1850\u170D\u193D\u1948\u1970ot;\u6AED\u0100cr\u16F6\u171Ek\u0200ceps\u1700\u1705\u170D\u1713ong;\u624Cpsilon;\u43F6rime;\u6035im\u0100;e\u171A\u171B\u623Dq;\u62CD\u0176\u1722\u1726ee;\u62BDed\u0100;g\u172C\u172D\u6305e\xBB\u172Drk\u0100;t\u135C\u1737brk;\u63B6\u0100oy\u1701\u1741;\u4431quo;\u601E\u0280cmprt\u1753\u175B\u1761\u1764\u1768aus\u0100;e\u010A\u0109ptyv;\u69B0s\xE9\u170Cno\xF5\u0113\u0180ahw\u176F\u1771\u1773;\u43B2;\u6136een;\u626Cr;\uC000\u{1D51F}g\u0380costuvw\u178D\u179D\u17B3\u17C1\u17D5\u17DB\u17DE\u0180aiu\u1794\u1796\u179A\xF0\u0760rc;\u65EFp\xBB\u1371\u0180dpt\u17A4\u17A8\u17ADot;\u6A00lus;\u6A01imes;\u6A02\u0271\u17B9\0\0\u17BEcup;\u6A06ar;\u6605riangle\u0100du\u17CD\u17D2own;\u65BDp;\u65B3plus;\u6A04e\xE5\u1444\xE5\u14ADarow;\u690D\u0180ako\u17ED\u1826\u1835\u0100cn\u17F2\u1823k\u0180lst\u17FA\u05AB\u1802ozenge;\u69EBriangle\u0200;dlr\u1812\u1813\u1818\u181D\u65B4own;\u65BEeft;\u65C2ight;\u65B8k;\u6423\u01B1\u182B\0\u1833\u01B2\u182F\0\u1831;\u6592;\u65914;\u6593ck;\u6588\u0100eo\u183E\u184D\u0100;q\u1843\u1846\uC000=\u20E5uiv;\uC000\u2261\u20E5t;\u6310\u0200ptwx\u1859\u185E\u1867\u186Cf;\uC000\u{1D553}\u0100;t\u13CB\u1863om\xBB\u13CCtie;\u62C8\u0600DHUVbdhmptuv\u1885\u1896\u18AA\u18BB\u18D7\u18DB\u18EC\u18FF\u1905\u190A\u1910\u1921\u0200LRlr\u188E\u1890\u1892\u1894;\u6557;\u6554;\u6556;\u6553\u0280;DUdu\u18A1\u18A2\u18A4\u18A6\u18A8\u6550;\u6566;\u6569;\u6564;\u6567\u0200LRlr\u18B3\u18B5\u18B7\u18B9;\u655D;\u655A;\u655C;\u6559\u0380;HLRhlr\u18CA\u18CB\u18CD\u18CF\u18D1\u18D3\u18D5\u6551;\u656C;\u6563;\u6560;\u656B;\u6562;\u655Fox;\u69C9\u0200LRlr\u18E4\u18E6\u18E8\u18EA;\u6555;\u6552;\u6510;\u650C\u0280;DUdu\u06BD\u18F7\u18F9\u18FB\u18FD;\u6565;\u6568;\u652C;\u6534inus;\u629Flus;\u629Eimes;\u62A0\u0200LRlr\u1919\u191B\u191D\u191F;\u655B;\u6558;\u6518;\u6514\u0380;HLRhlr\u1930\u1931\u1933\u1935\u1937\u1939\u193B\u6502;\u656A;\u6561;\u655E;\u653C;\u6524;\u651C\u0100ev\u0123\u1942bar\u803B\xA6\u40A6\u0200ceio\u1951\u1956\u195A\u1960r;\uC000\u{1D4B7}mi;\u604Fm\u0100;e\u171A\u171Cl\u0180;bh\u1968\u1969\u196B\u405C;\u69C5sub;\u67C8\u016C\u1974\u197El\u0100;e\u1979\u197A\u6022t\xBB\u197Ap\u0180;Ee\u012F\u1985\u1987;\u6AAE\u0100;q\u06DC\u06DB\u0CE1\u19A7\0\u19E8\u1A11\u1A15\u1A32\0\u1A37\u1A50\0\0\u1AB4\0\0\u1AC1\0\0\u1B21\u1B2E\u1B4D\u1B52\0\u1BFD\0\u1C0C\u0180cpr\u19AD\u19B2\u19DDute;\u4107\u0300;abcds\u19BF\u19C0\u19C4\u19CA\u19D5\u19D9\u6229nd;\u6A44rcup;\u6A49\u0100au\u19CF\u19D2p;\u6A4Bp;\u6A47ot;\u6A40;\uC000\u2229\uFE00\u0100eo\u19E2\u19E5t;\u6041\xEE\u0693\u0200aeiu\u19F0\u19FB\u1A01\u1A05\u01F0\u19F5\0\u19F8s;\u6A4Don;\u410Ddil\u803B\xE7\u40E7rc;\u4109ps\u0100;s\u1A0C\u1A0D\u6A4Cm;\u6A50ot;\u410B\u0180dmn\u1A1B\u1A20\u1A26il\u80BB\xB8\u01ADptyv;\u69B2t\u8100\xA2;e\u1A2D\u1A2E\u40A2r\xE4\u01B2r;\uC000\u{1D520}\u0180cei\u1A3D\u1A40\u1A4Dy;\u4447ck\u0100;m\u1A47\u1A48\u6713ark\xBB\u1A48;\u43C7r\u0380;Ecefms\u1A5F\u1A60\u1A62\u1A6B\u1AA4\u1AAA\u1AAE\u65CB;\u69C3\u0180;el\u1A69\u1A6A\u1A6D\u42C6q;\u6257e\u0261\u1A74\0\0\u1A88rrow\u0100lr\u1A7C\u1A81eft;\u61BAight;\u61BB\u0280RSacd\u1A92\u1A94\u1A96\u1A9A\u1A9F\xBB\u0F47;\u64C8st;\u629Birc;\u629Aash;\u629Dnint;\u6A10id;\u6AEFcir;\u69C2ubs\u0100;u\u1ABB\u1ABC\u6663it\xBB\u1ABC\u02EC\u1AC7\u1AD4\u1AFA\0\u1B0Aon\u0100;e\u1ACD\u1ACE\u403A\u0100;q\xC7\xC6\u026D\u1AD9\0\0\u1AE2a\u0100;t\u1ADE\u1ADF\u402C;\u4040\u0180;fl\u1AE8\u1AE9\u1AEB\u6201\xEE\u1160e\u0100mx\u1AF1\u1AF6ent\xBB\u1AE9e\xF3\u024D\u01E7\u1AFE\0\u1B07\u0100;d\u12BB\u1B02ot;\u6A6Dn\xF4\u0246\u0180fry\u1B10\u1B14\u1B17;\uC000\u{1D554}o\xE4\u0254\u8100\xA9;s\u0155\u1B1Dr;\u6117\u0100ao\u1B25\u1B29rr;\u61B5ss;\u6717\u0100cu\u1B32\u1B37r;\uC000\u{1D4B8}\u0100bp\u1B3C\u1B44\u0100;e\u1B41\u1B42\u6ACF;\u6AD1\u0100;e\u1B49\u1B4A\u6AD0;\u6AD2dot;\u62EF\u0380delprvw\u1B60\u1B6C\u1B77\u1B82\u1BAC\u1BD4\u1BF9arr\u0100lr\u1B68\u1B6A;\u6938;\u6935\u0270\u1B72\0\0\u1B75r;\u62DEc;\u62DFarr\u0100;p\u1B7F\u1B80\u61B6;\u693D\u0300;bcdos\u1B8F\u1B90\u1B96\u1BA1\u1BA5\u1BA8\u622Arcap;\u6A48\u0100au\u1B9B\u1B9Ep;\u6A46p;\u6A4Aot;\u628Dr;\u6A45;\uC000\u222A\uFE00\u0200alrv\u1BB5\u1BBF\u1BDE\u1BE3rr\u0100;m\u1BBC\u1BBD\u61B7;\u693Cy\u0180evw\u1BC7\u1BD4\u1BD8q\u0270\u1BCE\0\0\u1BD2re\xE3\u1B73u\xE3\u1B75ee;\u62CEedge;\u62CFen\u803B\xA4\u40A4earrow\u0100lr\u1BEE\u1BF3eft\xBB\u1B80ight\xBB\u1BBDe\xE4\u1BDD\u0100ci\u1C01\u1C07onin\xF4\u01F7nt;\u6231lcty;\u632D\u0980AHabcdefhijlorstuwz\u1C38\u1C3B\u1C3F\u1C5D\u1C69\u1C75\u1C8A\u1C9E\u1CAC\u1CB7\u1CFB\u1CFF\u1D0D\u1D7B\u1D91\u1DAB\u1DBB\u1DC6\u1DCDr\xF2\u0381ar;\u6965\u0200glrs\u1C48\u1C4D\u1C52\u1C54ger;\u6020eth;\u6138\xF2\u1133h\u0100;v\u1C5A\u1C5B\u6010\xBB\u090A\u016B\u1C61\u1C67arow;\u690Fa\xE3\u0315\u0100ay\u1C6E\u1C73ron;\u410F;\u4434\u0180;ao\u0332\u1C7C\u1C84\u0100gr\u02BF\u1C81r;\u61CAtseq;\u6A77\u0180glm\u1C91\u1C94\u1C98\u803B\xB0\u40B0ta;\u43B4ptyv;\u69B1\u0100ir\u1CA3\u1CA8sht;\u697F;\uC000\u{1D521}ar\u0100lr\u1CB3\u1CB5\xBB\u08DC\xBB\u101E\u0280aegsv\u1CC2\u0378\u1CD6\u1CDC\u1CE0m\u0180;os\u0326\u1CCA\u1CD4nd\u0100;s\u0326\u1CD1uit;\u6666amma;\u43DDin;\u62F2\u0180;io\u1CE7\u1CE8\u1CF8\u40F7de\u8100\xF7;o\u1CE7\u1CF0ntimes;\u62C7n\xF8\u1CF7cy;\u4452c\u026F\u1D06\0\0\u1D0Arn;\u631Eop;\u630D\u0280lptuw\u1D18\u1D1D\u1D22\u1D49\u1D55lar;\u4024f;\uC000\u{1D555}\u0280;emps\u030B\u1D2D\u1D37\u1D3D\u1D42q\u0100;d\u0352\u1D33ot;\u6251inus;\u6238lus;\u6214quare;\u62A1blebarwedg\xE5\xFAn\u0180adh\u112E\u1D5D\u1D67ownarrow\xF3\u1C83arpoon\u0100lr\u1D72\u1D76ef\xF4\u1CB4igh\xF4\u1CB6\u0162\u1D7F\u1D85karo\xF7\u0F42\u026F\u1D8A\0\0\u1D8Ern;\u631Fop;\u630C\u0180cot\u1D98\u1DA3\u1DA6\u0100ry\u1D9D\u1DA1;\uC000\u{1D4B9};\u4455l;\u69F6rok;\u4111\u0100dr\u1DB0\u1DB4ot;\u62F1i\u0100;f\u1DBA\u1816\u65BF\u0100ah\u1DC0\u1DC3r\xF2\u0429a\xF2\u0FA6angle;\u69A6\u0100ci\u1DD2\u1DD5y;\u445Fgrarr;\u67FF\u0900Dacdefglmnopqrstux\u1E01\u1E09\u1E19\u1E38\u0578\u1E3C\u1E49\u1E61\u1E7E\u1EA5\u1EAF\u1EBD\u1EE1\u1F2A\u1F37\u1F44\u1F4E\u1F5A\u0100Do\u1E06\u1D34o\xF4\u1C89\u0100cs\u1E0E\u1E14ute\u803B\xE9\u40E9ter;\u6A6E\u0200aioy\u1E22\u1E27\u1E31\u1E36ron;\u411Br\u0100;c\u1E2D\u1E2E\u6256\u803B\xEA\u40EAlon;\u6255;\u444Dot;\u4117\u0100Dr\u1E41\u1E45ot;\u6252;\uC000\u{1D522}\u0180;rs\u1E50\u1E51\u1E57\u6A9Aave\u803B\xE8\u40E8\u0100;d\u1E5C\u1E5D\u6A96ot;\u6A98\u0200;ils\u1E6A\u1E6B\u1E72\u1E74\u6A99nters;\u63E7;\u6113\u0100;d\u1E79\u1E7A\u6A95ot;\u6A97\u0180aps\u1E85\u1E89\u1E97cr;\u4113ty\u0180;sv\u1E92\u1E93\u1E95\u6205et\xBB\u1E93p\u01001;\u1E9D\u1EA4\u0133\u1EA1\u1EA3;\u6004;\u6005\u6003\u0100gs\u1EAA\u1EAC;\u414Bp;\u6002\u0100gp\u1EB4\u1EB8on;\u4119f;\uC000\u{1D556}\u0180als\u1EC4\u1ECE\u1ED2r\u0100;s\u1ECA\u1ECB\u62D5l;\u69E3us;\u6A71i\u0180;lv\u1EDA\u1EDB\u1EDF\u43B5on\xBB\u1EDB;\u43F5\u0200csuv\u1EEA\u1EF3\u1F0B\u1F23\u0100io\u1EEF\u1E31rc\xBB\u1E2E\u0269\u1EF9\0\0\u1EFB\xED\u0548ant\u0100gl\u1F02\u1F06tr\xBB\u1E5Dess\xBB\u1E7A\u0180aei\u1F12\u1F16\u1F1Als;\u403Dst;\u625Fv\u0100;D\u0235\u1F20D;\u6A78parsl;\u69E5\u0100Da\u1F2F\u1F33ot;\u6253rr;\u6971\u0180cdi\u1F3E\u1F41\u1EF8r;\u612Fo\xF4\u0352\u0100ah\u1F49\u1F4B;\u43B7\u803B\xF0\u40F0\u0100mr\u1F53\u1F57l\u803B\xEB\u40EBo;\u60AC\u0180cip\u1F61\u1F64\u1F67l;\u4021s\xF4\u056E\u0100eo\u1F6C\u1F74ctatio\xEE\u0559nential\xE5\u0579\u09E1\u1F92\0\u1F9E\0\u1FA1\u1FA7\0\0\u1FC6\u1FCC\0\u1FD3\0\u1FE6\u1FEA\u2000\0\u2008\u205Allingdotse\xF1\u1E44y;\u4444male;\u6640\u0180ilr\u1FAD\u1FB3\u1FC1lig;\u8000\uFB03\u0269\u1FB9\0\0\u1FBDg;\u8000\uFB00ig;\u8000\uFB04;\uC000\u{1D523}lig;\u8000\uFB01lig;\uC000fj\u0180alt\u1FD9\u1FDC\u1FE1t;\u666Dig;\u8000\uFB02ns;\u65B1of;\u4192\u01F0\u1FEE\0\u1FF3f;\uC000\u{1D557}\u0100ak\u05BF\u1FF7\u0100;v\u1FFC\u1FFD\u62D4;\u6AD9artint;\u6A0D\u0100ao\u200C\u2055\u0100cs\u2011\u2052\u03B1\u201A\u2030\u2038\u2045\u2048\0\u2050\u03B2\u2022\u2025\u2027\u202A\u202C\0\u202E\u803B\xBD\u40BD;\u6153\u803B\xBC\u40BC;\u6155;\u6159;\u615B\u01B3\u2034\0\u2036;\u6154;\u6156\u02B4\u203E\u2041\0\0\u2043\u803B\xBE\u40BE;\u6157;\u615C5;\u6158\u01B6\u204C\0\u204E;\u615A;\u615D8;\u615El;\u6044wn;\u6322cr;\uC000\u{1D4BB}\u0880Eabcdefgijlnorstv\u2082\u2089\u209F\u20A5\u20B0\u20B4\u20F0\u20F5\u20FA\u20FF\u2103\u2112\u2138\u0317\u213E\u2152\u219E\u0100;l\u064D\u2087;\u6A8C\u0180cmp\u2090\u2095\u209Dute;\u41F5ma\u0100;d\u209C\u1CDA\u43B3;\u6A86reve;\u411F\u0100iy\u20AA\u20AErc;\u411D;\u4433ot;\u4121\u0200;lqs\u063E\u0642\u20BD\u20C9\u0180;qs\u063E\u064C\u20C4lan\xF4\u0665\u0200;cdl\u0665\u20D2\u20D5\u20E5c;\u6AA9ot\u0100;o\u20DC\u20DD\u6A80\u0100;l\u20E2\u20E3\u6A82;\u6A84\u0100;e\u20EA\u20ED\uC000\u22DB\uFE00s;\u6A94r;\uC000\u{1D524}\u0100;g\u0673\u061Bmel;\u6137cy;\u4453\u0200;Eaj\u065A\u210C\u210E\u2110;\u6A92;\u6AA5;\u6AA4\u0200Eaes\u211B\u211D\u2129\u2134;\u6269p\u0100;p\u2123\u2124\u6A8Arox\xBB\u2124\u0100;q\u212E\u212F\u6A88\u0100;q\u212E\u211Bim;\u62E7pf;\uC000\u{1D558}\u0100ci\u2143\u2146r;\u610Am\u0180;el\u066B\u214E\u2150;\u6A8E;\u6A90\u8300>;cdlqr\u05EE\u2160\u216A\u216E\u2173\u2179\u0100ci\u2165\u2167;\u6AA7r;\u6A7Aot;\u62D7Par;\u6995uest;\u6A7C\u0280adels\u2184\u216A\u2190\u0656\u219B\u01F0\u2189\0\u218Epro\xF8\u209Er;\u6978q\u0100lq\u063F\u2196les\xF3\u2088i\xED\u066B\u0100en\u21A3\u21ADrtneqq;\uC000\u2269\uFE00\xC5\u21AA\u0500Aabcefkosy\u21C4\u21C7\u21F1\u21F5\u21FA\u2218\u221D\u222F\u2268\u227Dr\xF2\u03A0\u0200ilmr\u21D0\u21D4\u21D7\u21DBrs\xF0\u1484f\xBB\u2024il\xF4\u06A9\u0100dr\u21E0\u21E4cy;\u444A\u0180;cw\u08F4\u21EB\u21EFir;\u6948;\u61ADar;\u610Firc;\u4125\u0180alr\u2201\u220E\u2213rts\u0100;u\u2209\u220A\u6665it\xBB\u220Alip;\u6026con;\u62B9r;\uC000\u{1D525}s\u0100ew\u2223\u2229arow;\u6925arow;\u6926\u0280amopr\u223A\u223E\u2243\u225E\u2263rr;\u61FFtht;\u623Bk\u0100lr\u2249\u2253eftarrow;\u61A9ightarrow;\u61AAf;\uC000\u{1D559}bar;\u6015\u0180clt\u226F\u2274\u2278r;\uC000\u{1D4BD}as\xE8\u21F4rok;\u4127\u0100bp\u2282\u2287ull;\u6043hen\xBB\u1C5B\u0AE1\u22A3\0\u22AA\0\u22B8\u22C5\u22CE\0\u22D5\u22F3\0\0\u22F8\u2322\u2367\u2362\u237F\0\u2386\u23AA\u23B4cute\u803B\xED\u40ED\u0180;iy\u0771\u22B0\u22B5rc\u803B\xEE\u40EE;\u4438\u0100cx\u22BC\u22BFy;\u4435cl\u803B\xA1\u40A1\u0100fr\u039F\u22C9;\uC000\u{1D526}rave\u803B\xEC\u40EC\u0200;ino\u073E\u22DD\u22E9\u22EE\u0100in\u22E2\u22E6nt;\u6A0Ct;\u622Dfin;\u69DCta;\u6129lig;\u4133\u0180aop\u22FE\u231A\u231D\u0180cgt\u2305\u2308\u2317r;\u412B\u0180elp\u071F\u230F\u2313in\xE5\u078Ear\xF4\u0720h;\u4131f;\u62B7ed;\u41B5\u0280;cfot\u04F4\u232C\u2331\u233D\u2341are;\u6105in\u0100;t\u2338\u2339\u621Eie;\u69DDdo\xF4\u2319\u0280;celp\u0757\u234C\u2350\u235B\u2361al;\u62BA\u0100gr\u2355\u2359er\xF3\u1563\xE3\u234Darhk;\u6A17rod;\u6A3C\u0200cgpt\u236F\u2372\u2376\u237By;\u4451on;\u412Ff;\uC000\u{1D55A}a;\u43B9uest\u803B\xBF\u40BF\u0100ci\u238A\u238Fr;\uC000\u{1D4BE}n\u0280;Edsv\u04F4\u239B\u239D\u23A1\u04F3;\u62F9ot;\u62F5\u0100;v\u23A6\u23A7\u62F4;\u62F3\u0100;i\u0777\u23AElde;\u4129\u01EB\u23B8\0\u23BCcy;\u4456l\u803B\xEF\u40EF\u0300cfmosu\u23CC\u23D7\u23DC\u23E1\u23E7\u23F5\u0100iy\u23D1\u23D5rc;\u4135;\u4439r;\uC000\u{1D527}ath;\u4237pf;\uC000\u{1D55B}\u01E3\u23EC\0\u23F1r;\uC000\u{1D4BF}rcy;\u4458kcy;\u4454\u0400acfghjos\u240B\u2416\u2422\u2427\u242D\u2431\u2435\u243Bppa\u0100;v\u2413\u2414\u43BA;\u43F0\u0100ey\u241B\u2420dil;\u4137;\u443Ar;\uC000\u{1D528}reen;\u4138cy;\u4445cy;\u445Cpf;\uC000\u{1D55C}cr;\uC000\u{1D4C0}\u0B80ABEHabcdefghjlmnoprstuv\u2470\u2481\u2486\u248D\u2491\u250E\u253D\u255A\u2580\u264E\u265E\u2665\u2679\u267D\u269A\u26B2\u26D8\u275D\u2768\u278B\u27C0\u2801\u2812\u0180art\u2477\u247A\u247Cr\xF2\u09C6\xF2\u0395ail;\u691Barr;\u690E\u0100;g\u0994\u248B;\u6A8Bar;\u6962\u0963\u24A5\0\u24AA\0\u24B1\0\0\0\0\0\u24B5\u24BA\0\u24C6\u24C8\u24CD\0\u24F9ute;\u413Amptyv;\u69B4ra\xEE\u084Cbda;\u43BBg\u0180;dl\u088E\u24C1\u24C3;\u6991\xE5\u088E;\u6A85uo\u803B\xAB\u40ABr\u0400;bfhlpst\u0899\u24DE\u24E6\u24E9\u24EB\u24EE\u24F1\u24F5\u0100;f\u089D\u24E3s;\u691Fs;\u691D\xEB\u2252p;\u61ABl;\u6939im;\u6973l;\u61A2\u0180;ae\u24FF\u2500\u2504\u6AABil;\u6919\u0100;s\u2509\u250A\u6AAD;\uC000\u2AAD\uFE00\u0180abr\u2515\u2519\u251Drr;\u690Crk;\u6772\u0100ak\u2522\u252Cc\u0100ek\u2528\u252A;\u407B;\u405B\u0100es\u2531\u2533;\u698Bl\u0100du\u2539\u253B;\u698F;\u698D\u0200aeuy\u2546\u254B\u2556\u2558ron;\u413E\u0100di\u2550\u2554il;\u413C\xEC\u08B0\xE2\u2529;\u443B\u0200cqrs\u2563\u2566\u256D\u257Da;\u6936uo\u0100;r\u0E19\u1746\u0100du\u2572\u2577har;\u6967shar;\u694Bh;\u61B2\u0280;fgqs\u258B\u258C\u0989\u25F3\u25FF\u6264t\u0280ahlrt\u2598\u25A4\u25B7\u25C2\u25E8rrow\u0100;t\u0899\u25A1a\xE9\u24F6arpoon\u0100du\u25AF\u25B4own\xBB\u045Ap\xBB\u0966eftarrows;\u61C7ight\u0180ahs\u25CD\u25D6\u25DErrow\u0100;s\u08F4\u08A7arpoon\xF3\u0F98quigarro\xF7\u21F0hreetimes;\u62CB\u0180;qs\u258B\u0993\u25FAlan\xF4\u09AC\u0280;cdgs\u09AC\u260A\u260D\u261D\u2628c;\u6AA8ot\u0100;o\u2614\u2615\u6A7F\u0100;r\u261A\u261B\u6A81;\u6A83\u0100;e\u2622\u2625\uC000\u22DA\uFE00s;\u6A93\u0280adegs\u2633\u2639\u263D\u2649\u264Bppro\xF8\u24C6ot;\u62D6q\u0100gq\u2643\u2645\xF4\u0989gt\xF2\u248C\xF4\u099Bi\xED\u09B2\u0180ilr\u2655\u08E1\u265Asht;\u697C;\uC000\u{1D529}\u0100;E\u099C\u2663;\u6A91\u0161\u2669\u2676r\u0100du\u25B2\u266E\u0100;l\u0965\u2673;\u696Alk;\u6584cy;\u4459\u0280;acht\u0A48\u2688\u268B\u2691\u2696r\xF2\u25C1orne\xF2\u1D08ard;\u696Bri;\u65FA\u0100io\u269F\u26A4dot;\u4140ust\u0100;a\u26AC\u26AD\u63B0che\xBB\u26AD\u0200Eaes\u26BB\u26BD\u26C9\u26D4;\u6268p\u0100;p\u26C3\u26C4\u6A89rox\xBB\u26C4\u0100;q\u26CE\u26CF\u6A87\u0100;q\u26CE\u26BBim;\u62E6\u0400abnoptwz\u26E9\u26F4\u26F7\u271A\u272F\u2741\u2747\u2750\u0100nr\u26EE\u26F1g;\u67ECr;\u61FDr\xEB\u08C1g\u0180lmr\u26FF\u270D\u2714eft\u0100ar\u09E6\u2707ight\xE1\u09F2apsto;\u67FCight\xE1\u09FDparrow\u0100lr\u2725\u2729ef\xF4\u24EDight;\u61AC\u0180afl\u2736\u2739\u273Dr;\u6985;\uC000\u{1D55D}us;\u6A2Dimes;\u6A34\u0161\u274B\u274Fst;\u6217\xE1\u134E\u0180;ef\u2757\u2758\u1800\u65CAnge\xBB\u2758ar\u0100;l\u2764\u2765\u4028t;\u6993\u0280achmt\u2773\u2776\u277C\u2785\u2787r\xF2\u08A8orne\xF2\u1D8Car\u0100;d\u0F98\u2783;\u696D;\u600Eri;\u62BF\u0300achiqt\u2798\u279D\u0A40\u27A2\u27AE\u27BBquo;\u6039r;\uC000\u{1D4C1}m\u0180;eg\u09B2\u27AA\u27AC;\u6A8D;\u6A8F\u0100bu\u252A\u27B3o\u0100;r\u0E1F\u27B9;\u601Arok;\u4142\u8400<;cdhilqr\u082B\u27D2\u2639\u27DC\u27E0\u27E5\u27EA\u27F0\u0100ci\u27D7\u27D9;\u6AA6r;\u6A79re\xE5\u25F2mes;\u62C9arr;\u6976uest;\u6A7B\u0100Pi\u27F5\u27F9ar;\u6996\u0180;ef\u2800\u092D\u181B\u65C3r\u0100du\u2807\u280Dshar;\u694Ahar;\u6966\u0100en\u2817\u2821rtneqq;\uC000\u2268\uFE00\xC5\u281E\u0700Dacdefhilnopsu\u2840\u2845\u2882\u288E\u2893\u28A0\u28A5\u28A8\u28DA\u28E2\u28E4\u0A83\u28F3\u2902Dot;\u623A\u0200clpr\u284E\u2852\u2863\u287Dr\u803B\xAF\u40AF\u0100et\u2857\u2859;\u6642\u0100;e\u285E\u285F\u6720se\xBB\u285F\u0100;s\u103B\u2868to\u0200;dlu\u103B\u2873\u2877\u287Bow\xEE\u048Cef\xF4\u090F\xF0\u13D1ker;\u65AE\u0100oy\u2887\u288Cmma;\u6A29;\u443Cash;\u6014asuredangle\xBB\u1626r;\uC000\u{1D52A}o;\u6127\u0180cdn\u28AF\u28B4\u28C9ro\u803B\xB5\u40B5\u0200;acd\u1464\u28BD\u28C0\u28C4s\xF4\u16A7ir;\u6AF0ot\u80BB\xB7\u01B5us\u0180;bd\u28D2\u1903\u28D3\u6212\u0100;u\u1D3C\u28D8;\u6A2A\u0163\u28DE\u28E1p;\u6ADB\xF2\u2212\xF0\u0A81\u0100dp\u28E9\u28EEels;\u62A7f;\uC000\u{1D55E}\u0100ct\u28F8\u28FDr;\uC000\u{1D4C2}pos\xBB\u159D\u0180;lm\u2909\u290A\u290D\u43BCtimap;\u62B8\u0C00GLRVabcdefghijlmoprstuvw\u2942\u2953\u297E\u2989\u2998\u29DA\u29E9\u2A15\u2A1A\u2A58\u2A5D\u2A83\u2A95\u2AA4\u2AA8\u2B04\u2B07\u2B44\u2B7F\u2BAE\u2C34\u2C67\u2C7C\u2CE9\u0100gt\u2947\u294B;\uC000\u22D9\u0338\u0100;v\u2950\u0BCF\uC000\u226B\u20D2\u0180elt\u295A\u2972\u2976ft\u0100ar\u2961\u2967rrow;\u61CDightarrow;\u61CE;\uC000\u22D8\u0338\u0100;v\u297B\u0C47\uC000\u226A\u20D2ightarrow;\u61CF\u0100Dd\u298E\u2993ash;\u62AFash;\u62AE\u0280bcnpt\u29A3\u29A7\u29AC\u29B1\u29CCla\xBB\u02DEute;\u4144g;\uC000\u2220\u20D2\u0280;Eiop\u0D84\u29BC\u29C0\u29C5\u29C8;\uC000\u2A70\u0338d;\uC000\u224B\u0338s;\u4149ro\xF8\u0D84ur\u0100;a\u29D3\u29D4\u666El\u0100;s\u29D3\u0B38\u01F3\u29DF\0\u29E3p\u80BB\xA0\u0B37mp\u0100;e\u0BF9\u0C00\u0280aeouy\u29F4\u29FE\u2A03\u2A10\u2A13\u01F0\u29F9\0\u29FB;\u6A43on;\u4148dil;\u4146ng\u0100;d\u0D7E\u2A0Aot;\uC000\u2A6D\u0338p;\u6A42;\u443Dash;\u6013\u0380;Aadqsx\u0B92\u2A29\u2A2D\u2A3B\u2A41\u2A45\u2A50rr;\u61D7r\u0100hr\u2A33\u2A36k;\u6924\u0100;o\u13F2\u13F0ot;\uC000\u2250\u0338ui\xF6\u0B63\u0100ei\u2A4A\u2A4Ear;\u6928\xED\u0B98ist\u0100;s\u0BA0\u0B9Fr;\uC000\u{1D52B}\u0200Eest\u0BC5\u2A66\u2A79\u2A7C\u0180;qs\u0BBC\u2A6D\u0BE1\u0180;qs\u0BBC\u0BC5\u2A74lan\xF4\u0BE2i\xED\u0BEA\u0100;r\u0BB6\u2A81\xBB\u0BB7\u0180Aap\u2A8A\u2A8D\u2A91r\xF2\u2971rr;\u61AEar;\u6AF2\u0180;sv\u0F8D\u2A9C\u0F8C\u0100;d\u2AA1\u2AA2\u62FC;\u62FAcy;\u445A\u0380AEadest\u2AB7\u2ABA\u2ABE\u2AC2\u2AC5\u2AF6\u2AF9r\xF2\u2966;\uC000\u2266\u0338rr;\u619Ar;\u6025\u0200;fqs\u0C3B\u2ACE\u2AE3\u2AEFt\u0100ar\u2AD4\u2AD9rro\xF7\u2AC1ightarro\xF7\u2A90\u0180;qs\u0C3B\u2ABA\u2AEAlan\xF4\u0C55\u0100;s\u0C55\u2AF4\xBB\u0C36i\xED\u0C5D\u0100;r\u0C35\u2AFEi\u0100;e\u0C1A\u0C25i\xE4\u0D90\u0100pt\u2B0C\u2B11f;\uC000\u{1D55F}\u8180\xAC;in\u2B19\u2B1A\u2B36\u40ACn\u0200;Edv\u0B89\u2B24\u2B28\u2B2E;\uC000\u22F9\u0338ot;\uC000\u22F5\u0338\u01E1\u0B89\u2B33\u2B35;\u62F7;\u62F6i\u0100;v\u0CB8\u2B3C\u01E1\u0CB8\u2B41\u2B43;\u62FE;\u62FD\u0180aor\u2B4B\u2B63\u2B69r\u0200;ast\u0B7B\u2B55\u2B5A\u2B5Flle\xEC\u0B7Bl;\uC000\u2AFD\u20E5;\uC000\u2202\u0338lint;\u6A14\u0180;ce\u0C92\u2B70\u2B73u\xE5\u0CA5\u0100;c\u0C98\u2B78\u0100;e\u0C92\u2B7D\xF1\u0C98\u0200Aait\u2B88\u2B8B\u2B9D\u2BA7r\xF2\u2988rr\u0180;cw\u2B94\u2B95\u2B99\u619B;\uC000\u2933\u0338;\uC000\u219D\u0338ghtarrow\xBB\u2B95ri\u0100;e\u0CCB\u0CD6\u0380chimpqu\u2BBD\u2BCD\u2BD9\u2B04\u0B78\u2BE4\u2BEF\u0200;cer\u0D32\u2BC6\u0D37\u2BC9u\xE5\u0D45;\uC000\u{1D4C3}ort\u026D\u2B05\0\0\u2BD6ar\xE1\u2B56m\u0100;e\u0D6E\u2BDF\u0100;q\u0D74\u0D73su\u0100bp\u2BEB\u2BED\xE5\u0CF8\xE5\u0D0B\u0180bcp\u2BF6\u2C11\u2C19\u0200;Ees\u2BFF\u2C00\u0D22\u2C04\u6284;\uC000\u2AC5\u0338et\u0100;e\u0D1B\u2C0Bq\u0100;q\u0D23\u2C00c\u0100;e\u0D32\u2C17\xF1\u0D38\u0200;Ees\u2C22\u2C23\u0D5F\u2C27\u6285;\uC000\u2AC6\u0338et\u0100;e\u0D58\u2C2Eq\u0100;q\u0D60\u2C23\u0200gilr\u2C3D\u2C3F\u2C45\u2C47\xEC\u0BD7lde\u803B\xF1\u40F1\xE7\u0C43iangle\u0100lr\u2C52\u2C5Ceft\u0100;e\u0C1A\u2C5A\xF1\u0C26ight\u0100;e\u0CCB\u2C65\xF1\u0CD7\u0100;m\u2C6C\u2C6D\u43BD\u0180;es\u2C74\u2C75\u2C79\u4023ro;\u6116p;\u6007\u0480DHadgilrs\u2C8F\u2C94\u2C99\u2C9E\u2CA3\u2CB0\u2CB6\u2CD3\u2CE3ash;\u62ADarr;\u6904p;\uC000\u224D\u20D2ash;\u62AC\u0100et\u2CA8\u2CAC;\uC000\u2265\u20D2;\uC000>\u20D2nfin;\u69DE\u0180Aet\u2CBD\u2CC1\u2CC5rr;\u6902;\uC000\u2264\u20D2\u0100;r\u2CCA\u2CCD\uC000<\u20D2ie;\uC000\u22B4\u20D2\u0100At\u2CD8\u2CDCrr;\u6903rie;\uC000\u22B5\u20D2im;\uC000\u223C\u20D2\u0180Aan\u2CF0\u2CF4\u2D02rr;\u61D6r\u0100hr\u2CFA\u2CFDk;\u6923\u0100;o\u13E7\u13E5ear;\u6927\u1253\u1A95\0\0\0\0\0\0\0\0\0\0\0\0\0\u2D2D\0\u2D38\u2D48\u2D60\u2D65\u2D72\u2D84\u1B07\0\0\u2D8D\u2DAB\0\u2DC8\u2DCE\0\u2DDC\u2E19\u2E2B\u2E3E\u2E43\u0100cs\u2D31\u1A97ute\u803B\xF3\u40F3\u0100iy\u2D3C\u2D45r\u0100;c\u1A9E\u2D42\u803B\xF4\u40F4;\u443E\u0280abios\u1AA0\u2D52\u2D57\u01C8\u2D5Alac;\u4151v;\u6A38old;\u69BClig;\u4153\u0100cr\u2D69\u2D6Dir;\u69BF;\uC000\u{1D52C}\u036F\u2D79\0\0\u2D7C\0\u2D82n;\u42DBave\u803B\xF2\u40F2;\u69C1\u0100bm\u2D88\u0DF4ar;\u69B5\u0200acit\u2D95\u2D98\u2DA5\u2DA8r\xF2\u1A80\u0100ir\u2D9D\u2DA0r;\u69BEoss;\u69BBn\xE5\u0E52;\u69C0\u0180aei\u2DB1\u2DB5\u2DB9cr;\u414Dga;\u43C9\u0180cdn\u2DC0\u2DC5\u01CDron;\u43BF;\u69B6pf;\uC000\u{1D560}\u0180ael\u2DD4\u2DD7\u01D2r;\u69B7rp;\u69B9\u0380;adiosv\u2DEA\u2DEB\u2DEE\u2E08\u2E0D\u2E10\u2E16\u6228r\xF2\u1A86\u0200;efm\u2DF7\u2DF8\u2E02\u2E05\u6A5Dr\u0100;o\u2DFE\u2DFF\u6134f\xBB\u2DFF\u803B\xAA\u40AA\u803B\xBA\u40BAgof;\u62B6r;\u6A56lope;\u6A57;\u6A5B\u0180clo\u2E1F\u2E21\u2E27\xF2\u2E01ash\u803B\xF8\u40F8l;\u6298i\u016C\u2E2F\u2E34de\u803B\xF5\u40F5es\u0100;a\u01DB\u2E3As;\u6A36ml\u803B\xF6\u40F6bar;\u633D\u0AE1\u2E5E\0\u2E7D\0\u2E80\u2E9D\0\u2EA2\u2EB9\0\0\u2ECB\u0E9C\0\u2F13\0\0\u2F2B\u2FBC\0\u2FC8r\u0200;ast\u0403\u2E67\u2E72\u0E85\u8100\xB6;l\u2E6D\u2E6E\u40B6le\xEC\u0403\u0269\u2E78\0\0\u2E7Bm;\u6AF3;\u6AFDy;\u443Fr\u0280cimpt\u2E8B\u2E8F\u2E93\u1865\u2E97nt;\u4025od;\u402Eil;\u6030enk;\u6031r;\uC000\u{1D52D}\u0180imo\u2EA8\u2EB0\u2EB4\u0100;v\u2EAD\u2EAE\u43C6;\u43D5ma\xF4\u0A76ne;\u660E\u0180;tv\u2EBF\u2EC0\u2EC8\u43C0chfork\xBB\u1FFD;\u43D6\u0100au\u2ECF\u2EDFn\u0100ck\u2ED5\u2EDDk\u0100;h\u21F4\u2EDB;\u610E\xF6\u21F4s\u0480;abcdemst\u2EF3\u2EF4\u1908\u2EF9\u2EFD\u2F04\u2F06\u2F0A\u2F0E\u402Bcir;\u6A23ir;\u6A22\u0100ou\u1D40\u2F02;\u6A25;\u6A72n\u80BB\xB1\u0E9Dim;\u6A26wo;\u6A27\u0180ipu\u2F19\u2F20\u2F25ntint;\u6A15f;\uC000\u{1D561}nd\u803B\xA3\u40A3\u0500;Eaceinosu\u0EC8\u2F3F\u2F41\u2F44\u2F47\u2F81\u2F89\u2F92\u2F7E\u2FB6;\u6AB3p;\u6AB7u\xE5\u0ED9\u0100;c\u0ECE\u2F4C\u0300;acens\u0EC8\u2F59\u2F5F\u2F66\u2F68\u2F7Eppro\xF8\u2F43urlye\xF1\u0ED9\xF1\u0ECE\u0180aes\u2F6F\u2F76\u2F7Approx;\u6AB9qq;\u6AB5im;\u62E8i\xED\u0EDFme\u0100;s\u2F88\u0EAE\u6032\u0180Eas\u2F78\u2F90\u2F7A\xF0\u2F75\u0180dfp\u0EEC\u2F99\u2FAF\u0180als\u2FA0\u2FA5\u2FAAlar;\u632Eine;\u6312urf;\u6313\u0100;t\u0EFB\u2FB4\xEF\u0EFBrel;\u62B0\u0100ci\u2FC0\u2FC5r;\uC000\u{1D4C5};\u43C8ncsp;\u6008\u0300fiopsu\u2FDA\u22E2\u2FDF\u2FE5\u2FEB\u2FF1r;\uC000\u{1D52E}pf;\uC000\u{1D562}rime;\u6057cr;\uC000\u{1D4C6}\u0180aeo\u2FF8\u3009\u3013t\u0100ei\u2FFE\u3005rnion\xF3\u06B0nt;\u6A16st\u0100;e\u3010\u3011\u403F\xF1\u1F19\xF4\u0F14\u0A80ABHabcdefhilmnoprstux\u3040\u3051\u3055\u3059\u30E0\u310E\u312B\u3147\u3162\u3172\u318E\u3206\u3215\u3224\u3229\u3258\u326E\u3272\u3290\u32B0\u32B7\u0180art\u3047\u304A\u304Cr\xF2\u10B3\xF2\u03DDail;\u691Car\xF2\u1C65ar;\u6964\u0380cdenqrt\u3068\u3075\u3078\u307F\u308F\u3094\u30CC\u0100eu\u306D\u3071;\uC000\u223D\u0331te;\u4155i\xE3\u116Emptyv;\u69B3g\u0200;del\u0FD1\u3089\u308B\u308D;\u6992;\u69A5\xE5\u0FD1uo\u803B\xBB\u40BBr\u0580;abcfhlpstw\u0FDC\u30AC\u30AF\u30B7\u30B9\u30BC\u30BE\u30C0\u30C3\u30C7\u30CAp;\u6975\u0100;f\u0FE0\u30B4s;\u6920;\u6933s;\u691E\xEB\u225D\xF0\u272El;\u6945im;\u6974l;\u61A3;\u619D\u0100ai\u30D1\u30D5il;\u691Ao\u0100;n\u30DB\u30DC\u6236al\xF3\u0F1E\u0180abr\u30E7\u30EA\u30EEr\xF2\u17E5rk;\u6773\u0100ak\u30F3\u30FDc\u0100ek\u30F9\u30FB;\u407D;\u405D\u0100es\u3102\u3104;\u698Cl\u0100du\u310A\u310C;\u698E;\u6990\u0200aeuy\u3117\u311C\u3127\u3129ron;\u4159\u0100di\u3121\u3125il;\u4157\xEC\u0FF2\xE2\u30FA;\u4440\u0200clqs\u3134\u3137\u313D\u3144a;\u6937dhar;\u6969uo\u0100;r\u020E\u020Dh;\u61B3\u0180acg\u314E\u315F\u0F44l\u0200;ips\u0F78\u3158\u315B\u109Cn\xE5\u10BBar\xF4\u0FA9t;\u65AD\u0180ilr\u3169\u1023\u316Esht;\u697D;\uC000\u{1D52F}\u0100ao\u3177\u3186r\u0100du\u317D\u317F\xBB\u047B\u0100;l\u1091\u3184;\u696C\u0100;v\u318B\u318C\u43C1;\u43F1\u0180gns\u3195\u31F9\u31FCht\u0300ahlrst\u31A4\u31B0\u31C2\u31D8\u31E4\u31EErrow\u0100;t\u0FDC\u31ADa\xE9\u30C8arpoon\u0100du\u31BB\u31BFow\xEE\u317Ep\xBB\u1092eft\u0100ah\u31CA\u31D0rrow\xF3\u0FEAarpoon\xF3\u0551ightarrows;\u61C9quigarro\xF7\u30CBhreetimes;\u62CCg;\u42DAingdotse\xF1\u1F32\u0180ahm\u320D\u3210\u3213r\xF2\u0FEAa\xF2\u0551;\u600Foust\u0100;a\u321E\u321F\u63B1che\xBB\u321Fmid;\u6AEE\u0200abpt\u3232\u323D\u3240\u3252\u0100nr\u3237\u323Ag;\u67EDr;\u61FEr\xEB\u1003\u0180afl\u3247\u324A\u324Er;\u6986;\uC000\u{1D563}us;\u6A2Eimes;\u6A35\u0100ap\u325D\u3267r\u0100;g\u3263\u3264\u4029t;\u6994olint;\u6A12ar\xF2\u31E3\u0200achq\u327B\u3280\u10BC\u3285quo;\u603Ar;\uC000\u{1D4C7}\u0100bu\u30FB\u328Ao\u0100;r\u0214\u0213\u0180hir\u3297\u329B\u32A0re\xE5\u31F8mes;\u62CAi\u0200;efl\u32AA\u1059\u1821\u32AB\u65B9tri;\u69CEluhar;\u6968;\u611E\u0D61\u32D5\u32DB\u32DF\u332C\u3338\u3371\0\u337A\u33A4\0\0\u33EC\u33F0\0\u3428\u3448\u345A\u34AD\u34B1\u34CA\u34F1\0\u3616\0\0\u3633cute;\u415Bqu\xEF\u27BA\u0500;Eaceinpsy\u11ED\u32F3\u32F5\u32FF\u3302\u330B\u330F\u331F\u3326\u3329;\u6AB4\u01F0\u32FA\0\u32FC;\u6AB8on;\u4161u\xE5\u11FE\u0100;d\u11F3\u3307il;\u415Frc;\u415D\u0180Eas\u3316\u3318\u331B;\u6AB6p;\u6ABAim;\u62E9olint;\u6A13i\xED\u1204;\u4441ot\u0180;be\u3334\u1D47\u3335\u62C5;\u6A66\u0380Aacmstx\u3346\u334A\u3357\u335B\u335E\u3363\u336Drr;\u61D8r\u0100hr\u3350\u3352\xEB\u2228\u0100;o\u0A36\u0A34t\u803B\xA7\u40A7i;\u403Bwar;\u6929m\u0100in\u3369\xF0nu\xF3\xF1t;\u6736r\u0100;o\u3376\u2055\uC000\u{1D530}\u0200acoy\u3382\u3386\u3391\u33A0rp;\u666F\u0100hy\u338B\u338Fcy;\u4449;\u4448rt\u026D\u3399\0\0\u339Ci\xE4\u1464ara\xEC\u2E6F\u803B\xAD\u40AD\u0100gm\u33A8\u33B4ma\u0180;fv\u33B1\u33B2\u33B2\u43C3;\u43C2\u0400;deglnpr\u12AB\u33C5\u33C9\u33CE\u33D6\u33DE\u33E1\u33E6ot;\u6A6A\u0100;q\u12B1\u12B0\u0100;E\u33D3\u33D4\u6A9E;\u6AA0\u0100;E\u33DB\u33DC\u6A9D;\u6A9Fe;\u6246lus;\u6A24arr;\u6972ar\xF2\u113D\u0200aeit\u33F8\u3408\u340F\u3417\u0100ls\u33FD\u3404lsetm\xE9\u336Ahp;\u6A33parsl;\u69E4\u0100dl\u1463\u3414e;\u6323\u0100;e\u341C\u341D\u6AAA\u0100;s\u3422\u3423\u6AAC;\uC000\u2AAC\uFE00\u0180flp\u342E\u3433\u3442tcy;\u444C\u0100;b\u3438\u3439\u402F\u0100;a\u343E\u343F\u69C4r;\u633Ff;\uC000\u{1D564}a\u0100dr\u344D\u0402es\u0100;u\u3454\u3455\u6660it\xBB\u3455\u0180csu\u3460\u3479\u349F\u0100au\u3465\u346Fp\u0100;s\u1188\u346B;\uC000\u2293\uFE00p\u0100;s\u11B4\u3475;\uC000\u2294\uFE00u\u0100bp\u347F\u348F\u0180;es\u1197\u119C\u3486et\u0100;e\u1197\u348D\xF1\u119D\u0180;es\u11A8\u11AD\u3496et\u0100;e\u11A8\u349D\xF1\u11AE\u0180;af\u117B\u34A6\u05B0r\u0165\u34AB\u05B1\xBB\u117Car\xF2\u1148\u0200cemt\u34B9\u34BE\u34C2\u34C5r;\uC000\u{1D4C8}tm\xEE\xF1i\xEC\u3415ar\xE6\u11BE\u0100ar\u34CE\u34D5r\u0100;f\u34D4\u17BF\u6606\u0100an\u34DA\u34EDight\u0100ep\u34E3\u34EApsilo\xEE\u1EE0h\xE9\u2EAFs\xBB\u2852\u0280bcmnp\u34FB\u355E\u1209\u358B\u358E\u0480;Edemnprs\u350E\u350F\u3511\u3515\u351E\u3523\u352C\u3531\u3536\u6282;\u6AC5ot;\u6ABD\u0100;d\u11DA\u351Aot;\u6AC3ult;\u6AC1\u0100Ee\u3528\u352A;\u6ACB;\u628Alus;\u6ABFarr;\u6979\u0180eiu\u353D\u3552\u3555t\u0180;en\u350E\u3545\u354Bq\u0100;q\u11DA\u350Feq\u0100;q\u352B\u3528m;\u6AC7\u0100bp\u355A\u355C;\u6AD5;\u6AD3c\u0300;acens\u11ED\u356C\u3572\u3579\u357B\u3326ppro\xF8\u32FAurlye\xF1\u11FE\xF1\u11F3\u0180aes\u3582\u3588\u331Bppro\xF8\u331Aq\xF1\u3317g;\u666A\u0680123;Edehlmnps\u35A9\u35AC\u35AF\u121C\u35B2\u35B4\u35C0\u35C9\u35D5\u35DA\u35DF\u35E8\u35ED\u803B\xB9\u40B9\u803B\xB2\u40B2\u803B\xB3\u40B3;\u6AC6\u0100os\u35B9\u35BCt;\u6ABEub;\u6AD8\u0100;d\u1222\u35C5ot;\u6AC4s\u0100ou\u35CF\u35D2l;\u67C9b;\u6AD7arr;\u697Bult;\u6AC2\u0100Ee\u35E4\u35E6;\u6ACC;\u628Blus;\u6AC0\u0180eiu\u35F4\u3609\u360Ct\u0180;en\u121C\u35FC\u3602q\u0100;q\u1222\u35B2eq\u0100;q\u35E7\u35E4m;\u6AC8\u0100bp\u3611\u3613;\u6AD4;\u6AD6\u0180Aan\u361C\u3620\u362Drr;\u61D9r\u0100hr\u3626\u3628\xEB\u222E\u0100;o\u0A2B\u0A29war;\u692Alig\u803B\xDF\u40DF\u0BE1\u3651\u365D\u3660\u12CE\u3673\u3679\0\u367E\u36C2\0\0\0\0\0\u36DB\u3703\0\u3709\u376C\0\0\0\u3787\u0272\u3656\0\0\u365Bget;\u6316;\u43C4r\xEB\u0E5F\u0180aey\u3666\u366B\u3670ron;\u4165dil;\u4163;\u4442lrec;\u6315r;\uC000\u{1D531}\u0200eiko\u3686\u369D\u36B5\u36BC\u01F2\u368B\0\u3691e\u01004f\u1284\u1281a\u0180;sv\u3698\u3699\u369B\u43B8ym;\u43D1\u0100cn\u36A2\u36B2k\u0100as\u36A8\u36AEppro\xF8\u12C1im\xBB\u12ACs\xF0\u129E\u0100as\u36BA\u36AE\xF0\u12C1rn\u803B\xFE\u40FE\u01EC\u031F\u36C6\u22E7es\u8180\xD7;bd\u36CF\u36D0\u36D8\u40D7\u0100;a\u190F\u36D5r;\u6A31;\u6A30\u0180eps\u36E1\u36E3\u3700\xE1\u2A4D\u0200;bcf\u0486\u36EC\u36F0\u36F4ot;\u6336ir;\u6AF1\u0100;o\u36F9\u36FC\uC000\u{1D565}rk;\u6ADA\xE1\u3362rime;\u6034\u0180aip\u370F\u3712\u3764d\xE5\u1248\u0380adempst\u3721\u374D\u3740\u3751\u3757\u375C\u375Fngle\u0280;dlqr\u3730\u3731\u3736\u3740\u3742\u65B5own\xBB\u1DBBeft\u0100;e\u2800\u373E\xF1\u092E;\u625Cight\u0100;e\u32AA\u374B\xF1\u105Aot;\u65ECinus;\u6A3Alus;\u6A39b;\u69CDime;\u6A3Bezium;\u63E2\u0180cht\u3772\u377D\u3781\u0100ry\u3777\u377B;\uC000\u{1D4C9};\u4446cy;\u445Brok;\u4167\u0100io\u378B\u378Ex\xF4\u1777head\u0100lr\u3797\u37A0eftarro\xF7\u084Fightarrow\xBB\u0F5D\u0900AHabcdfghlmoprstuw\u37D0\u37D3\u37D7\u37E4\u37F0\u37FC\u380E\u381C\u3823\u3834\u3851\u385D\u386B\u38A9\u38CC\u38D2\u38EA\u38F6r\xF2\u03EDar;\u6963\u0100cr\u37DC\u37E2ute\u803B\xFA\u40FA\xF2\u1150r\u01E3\u37EA\0\u37EDy;\u445Eve;\u416D\u0100iy\u37F5\u37FArc\u803B\xFB\u40FB;\u4443\u0180abh\u3803\u3806\u380Br\xF2\u13ADlac;\u4171a\xF2\u13C3\u0100ir\u3813\u3818sht;\u697E;\uC000\u{1D532}rave\u803B\xF9\u40F9\u0161\u3827\u3831r\u0100lr\u382C\u382E\xBB\u0957\xBB\u1083lk;\u6580\u0100ct\u3839\u384D\u026F\u383F\0\0\u384Arn\u0100;e\u3845\u3846\u631Cr\xBB\u3846op;\u630Fri;\u65F8\u0100al\u3856\u385Acr;\u416B\u80BB\xA8\u0349\u0100gp\u3862\u3866on;\u4173f;\uC000\u{1D566}\u0300adhlsu\u114B\u3878\u387D\u1372\u3891\u38A0own\xE1\u13B3arpoon\u0100lr\u3888\u388Cef\xF4\u382Digh\xF4\u382Fi\u0180;hl\u3899\u389A\u389C\u43C5\xBB\u13FAon\xBB\u389Aparrows;\u61C8\u0180cit\u38B0\u38C4\u38C8\u026F\u38B6\0\0\u38C1rn\u0100;e\u38BC\u38BD\u631Dr\xBB\u38BDop;\u630Eng;\u416Fri;\u65F9cr;\uC000\u{1D4CA}\u0180dir\u38D9\u38DD\u38E2ot;\u62F0lde;\u4169i\u0100;f\u3730\u38E8\xBB\u1813\u0100am\u38EF\u38F2r\xF2\u38A8l\u803B\xFC\u40FCangle;\u69A7\u0780ABDacdeflnoprsz\u391C\u391F\u3929\u392D\u39B5\u39B8\u39BD\u39DF\u39E4\u39E8\u39F3\u39F9\u39FD\u3A01\u3A20r\xF2\u03F7ar\u0100;v\u3926\u3927\u6AE8;\u6AE9as\xE8\u03E1\u0100nr\u3932\u3937grt;\u699C\u0380eknprst\u34E3\u3946\u394B\u3952\u395D\u3964\u3996app\xE1\u2415othin\xE7\u1E96\u0180hir\u34EB\u2EC8\u3959op\xF4\u2FB5\u0100;h\u13B7\u3962\xEF\u318D\u0100iu\u3969\u396Dgm\xE1\u33B3\u0100bp\u3972\u3984setneq\u0100;q\u397D\u3980\uC000\u228A\uFE00;\uC000\u2ACB\uFE00setneq\u0100;q\u398F\u3992\uC000\u228B\uFE00;\uC000\u2ACC\uFE00\u0100hr\u399B\u399Fet\xE1\u369Ciangle\u0100lr\u39AA\u39AFeft\xBB\u0925ight\xBB\u1051y;\u4432ash\xBB\u1036\u0180elr\u39C4\u39D2\u39D7\u0180;be\u2DEA\u39CB\u39CFar;\u62BBq;\u625Alip;\u62EE\u0100bt\u39DC\u1468a\xF2\u1469r;\uC000\u{1D533}tr\xE9\u39AEsu\u0100bp\u39EF\u39F1\xBB\u0D1C\xBB\u0D59pf;\uC000\u{1D567}ro\xF0\u0EFBtr\xE9\u39B4\u0100cu\u3A06\u3A0Br;\uC000\u{1D4CB}\u0100bp\u3A10\u3A18n\u0100Ee\u3980\u3A16\xBB\u397En\u0100Ee\u3992\u3A1E\xBB\u3990igzag;\u699A\u0380cefoprs\u3A36\u3A3B\u3A56\u3A5B\u3A54\u3A61\u3A6Airc;\u4175\u0100di\u3A40\u3A51\u0100bg\u3A45\u3A49ar;\u6A5Fe\u0100;q\u15FA\u3A4F;\u6259erp;\u6118r;\uC000\u{1D534}pf;\uC000\u{1D568}\u0100;e\u1479\u3A66at\xE8\u1479cr;\uC000\u{1D4CC}\u0AE3\u178E\u3A87\0\u3A8B\0\u3A90\u3A9B\0\0\u3A9D\u3AA8\u3AAB\u3AAF\0\0\u3AC3\u3ACE\0\u3AD8\u17DC\u17DFtr\xE9\u17D1r;\uC000\u{1D535}\u0100Aa\u3A94\u3A97r\xF2\u03C3r\xF2\u09F6;\u43BE\u0100Aa\u3AA1\u3AA4r\xF2\u03B8r\xF2\u09EBa\xF0\u2713is;\u62FB\u0180dpt\u17A4\u3AB5\u3ABE\u0100fl\u3ABA\u17A9;\uC000\u{1D569}im\xE5\u17B2\u0100Aa\u3AC7\u3ACAr\xF2\u03CEr\xF2\u0A01\u0100cq\u3AD2\u17B8r;\uC000\u{1D4CD}\u0100pt\u17D6\u3ADCr\xE9\u17D4\u0400acefiosu\u3AF0\u3AFD\u3B08\u3B0C\u3B11\u3B15\u3B1B\u3B21c\u0100uy\u3AF6\u3AFBte\u803B\xFD\u40FD;\u444F\u0100iy\u3B02\u3B06rc;\u4177;\u444Bn\u803B\xA5\u40A5r;\uC000\u{1D536}cy;\u4457pf;\uC000\u{1D56A}cr;\uC000\u{1D4CE}\u0100cm\u3B26\u3B29y;\u444El\u803B\xFF\u40FF\u0500acdefhiosw\u3B42\u3B48\u3B54\u3B58\u3B64\u3B69\u3B6D\u3B74\u3B7A\u3B80cute;\u417A\u0100ay\u3B4D\u3B52ron;\u417E;\u4437ot;\u417C\u0100et\u3B5D\u3B61tr\xE6\u155Fa;\u43B6r;\uC000\u{1D537}cy;\u4436grarr;\u61DDpf;\uC000\u{1D56B}cr;\uC000\u{1D4CF}\u0100jn\u3B85\u3B87;\u600Dj;\u600C'.split("").map((function(e10) {
    return e10.charCodeAt(0);
  })));
}));
qe(Ao);
var go = Ke((function(e9, t3) {
  Object.defineProperty(t3, "__esModule", { value: true }), t3.default = new Uint16Array("\u0200aglq	\x1B\u026D\0\0p;\u4026os;\u4027t;\u403Et;\u403Cuot;\u4022".split("").map((function(e10) {
    return e10.charCodeAt(0);
  })));
}));
qe(go);
var No = Ke((function(e9, t3) {
  var n2;
  Object.defineProperty(t3, "__esModule", { value: true }), t3.replaceCodePoint = t3.fromCodePoint = void 0;
  var r2 = /* @__PURE__ */ new Map([[0, 65533], [128, 8364], [130, 8218], [131, 402], [132, 8222], [133, 8230], [134, 8224], [135, 8225], [136, 710], [137, 8240], [138, 352], [139, 8249], [140, 338], [142, 381], [145, 8216], [146, 8217], [147, 8220], [148, 8221], [149, 8226], [150, 8211], [151, 8212], [152, 732], [153, 8482], [154, 353], [155, 8250], [156, 339], [158, 382], [159, 376]]);
  function i2(e10) {
    var t4;
    return e10 >= 55296 && e10 <= 57343 || e10 > 1114111 ? 65533 : null !== (t4 = r2.get(e10)) && void 0 !== t4 ? t4 : e10;
  }
  t3.fromCodePoint = null !== (n2 = String.fromCodePoint) && void 0 !== n2 ? n2 : function(e10) {
    var t4 = "";
    return e10 > 65535 && (e10 -= 65536, t4 += String.fromCharCode(e10 >>> 10 & 1023 | 55296), e10 = 56320 | 1023 & e10), t4 += String.fromCharCode(e10);
  }, t3.replaceCodePoint = i2, t3.default = function(e10) {
    return (0, t3.fromCodePoint)(i2(e10));
  };
}));
qe(No), No.replaceCodePoint, No.fromCodePoint;
var Co = Ao;
var Io = go;
var So = No;
var bo = Ke((function(e9, t3) {
  var n2 = Ge && Ge.__importDefault || function(e10) {
    return e10 && e10.__esModule ? e10 : { default: e10 };
  };
  Object.defineProperty(t3, "__esModule", { value: true }), t3.decodeXML = t3.decodeHTMLStrict = t3.decodeHTML = t3.determineBranch = t3.BinTrieFlags = t3.fromCodePoint = t3.replaceCodePoint = t3.decodeCodePoint = t3.xmlDecodeTree = t3.htmlDecodeTree = void 0;
  var r2 = n2(Co);
  t3.htmlDecodeTree = r2.default;
  var i2 = n2(Io);
  t3.xmlDecodeTree = i2.default;
  var s2 = n2(So);
  t3.decodeCodePoint = s2.default;
  var a2, o2, c2 = So;
  function l2(e10) {
    return function(t4, n3) {
      for (var r3 = "", i3 = 0, c3 = 0; (c3 = t4.indexOf("&", c3)) >= 0; ) if (r3 += t4.slice(i3, c3), i3 = c3, c3 += 1, t4.charCodeAt(c3) !== a2.NUM) {
        for (var l3 = 0, u3 = 1, p4 = 0, f2 = e10[p4]; c3 < t4.length && !((p4 = h2(e10, f2, p4 + 1, t4.charCodeAt(c3))) < 0); c3++, u3++) {
          var d3 = (f2 = e10[p4]) & o2.VALUE_LENGTH;
          if (d3) {
            var E2;
            if (n3 && t4.charCodeAt(c3) !== a2.SEMI || (l3 = p4, u3 = 0), 0 === (E2 = (d3 >> 14) - 1)) break;
            p4 += E2;
          }
        }
        if (0 !== l3) r3 += 1 === (E2 = (e10[l3] & o2.VALUE_LENGTH) >> 14) ? String.fromCharCode(e10[l3] & ~o2.VALUE_LENGTH) : 2 === E2 ? String.fromCharCode(e10[l3 + 1]) : String.fromCharCode(e10[l3 + 1], e10[l3 + 2]), i3 = c3 - u3 + 1;
      } else {
        var m2 = c3 + 1, T2 = 10, _2 = t4.charCodeAt(m2);
        (_2 | a2.To_LOWER_BIT) === a2.LOWER_X && (T2 = 16, c3 += 1, m2 += 1);
        do {
          _2 = t4.charCodeAt(++c3);
        } while (_2 >= a2.ZERO && _2 <= a2.NINE || 16 === T2 && (_2 | a2.To_LOWER_BIT) >= a2.LOWER_A && (_2 | a2.To_LOWER_BIT) <= a2.LOWER_F);
        if (m2 !== c3) {
          var A2 = t4.substring(m2, c3), g2 = parseInt(A2, T2);
          if (t4.charCodeAt(c3) === a2.SEMI) c3 += 1;
          else if (n3) continue;
          r3 += (0, s2.default)(g2), i3 = c3;
        }
      }
      return r3 + t4.slice(i3);
    };
  }
  function h2(e10, t4, n3, r3) {
    var i3 = (t4 & o2.BRANCH_LENGTH) >> 7, s3 = t4 & o2.JUMP_TABLE;
    if (0 === i3) return 0 !== s3 && r3 === s3 ? n3 : -1;
    if (s3) {
      var a3 = r3 - s3;
      return a3 < 0 || a3 >= i3 ? -1 : e10[n3 + a3] - 1;
    }
    for (var c3 = n3, l3 = c3 + i3 - 1; c3 <= l3; ) {
      var h3 = c3 + l3 >>> 1, u3 = e10[h3];
      if (u3 < r3) c3 = h3 + 1;
      else {
        if (!(u3 > r3)) return e10[h3 + i3];
        l3 = h3 - 1;
      }
    }
    return -1;
  }
  Object.defineProperty(t3, "replaceCodePoint", { enumerable: true, get: function() {
    return c2.replaceCodePoint;
  } }), Object.defineProperty(t3, "fromCodePoint", { enumerable: true, get: function() {
    return c2.fromCodePoint;
  } }), (function(e10) {
    e10[e10.NUM = 35] = "NUM", e10[e10.SEMI = 59] = "SEMI", e10[e10.ZERO = 48] = "ZERO", e10[e10.NINE = 57] = "NINE", e10[e10.LOWER_A = 97] = "LOWER_A", e10[e10.LOWER_F = 102] = "LOWER_F", e10[e10.LOWER_X = 120] = "LOWER_X", e10[e10.To_LOWER_BIT = 32] = "To_LOWER_BIT";
  })(a2 || (a2 = {})), (function(e10) {
    e10[e10.VALUE_LENGTH = 49152] = "VALUE_LENGTH", e10[e10.BRANCH_LENGTH = 16256] = "BRANCH_LENGTH", e10[e10.JUMP_TABLE = 127] = "JUMP_TABLE";
  })(o2 = t3.BinTrieFlags || (t3.BinTrieFlags = {})), t3.determineBranch = h2;
  var u2 = l2(r2.default), p3 = l2(i2.default);
  t3.decodeHTML = function(e10) {
    return u2(e10, false);
  }, t3.decodeHTMLStrict = function(e10) {
    return u2(e10, true);
  }, t3.decodeXML = function(e10) {
    return p3(e10, true);
  };
}));
qe(bo), bo.decodeXML, bo.decodeHTMLStrict, bo.decodeHTML;
var Oo = bo.determineBranch;
var yo = bo.BinTrieFlags;
var Lo = bo.fromCodePoint;
var ko = bo.replaceCodePoint;
bo.decodeCodePoint;
var vo;
var Do;
var Ro;
var Mo;
var Po;
var xo = bo.xmlDecodeTree;
var wo = bo.htmlDecodeTree;
!(function(e9) {
  e9.HTML = "http://www.w3.org/1999/xhtml", e9.MATHML = "http://www.w3.org/1998/Math/MathML", e9.SVG = "http://www.w3.org/2000/svg", e9.XLINK = "http://www.w3.org/1999/xlink", e9.XML = "http://www.w3.org/XML/1998/namespace", e9.XMLNS = "http://www.w3.org/2000/xmlns/";
})(vo = vo || (vo = {})), (function(e9) {
  e9.TYPE = "type", e9.ACTION = "action", e9.ENCODING = "encoding", e9.PROMPT = "prompt", e9.NAME = "name", e9.COLOR = "color", e9.FACE = "face", e9.SIZE = "size";
})(Do = Do || (Do = {})), (function(e9) {
  e9.NO_QUIRKS = "no-quirks", e9.QUIRKS = "quirks", e9.LIMITED_QUIRKS = "limited-quirks";
})(Ro = Ro || (Ro = {})), (function(e9) {
  e9.A = "a", e9.ADDRESS = "address", e9.ANNOTATION_XML = "annotation-xml", e9.APPLET = "applet", e9.AREA = "area", e9.ARTICLE = "article", e9.ASIDE = "aside", e9.B = "b", e9.BASE = "base", e9.BASEFONT = "basefont", e9.BGSOUND = "bgsound", e9.BIG = "big", e9.BLOCKQUOTE = "blockquote", e9.BODY = "body", e9.BR = "br", e9.BUTTON = "button", e9.CAPTION = "caption", e9.CENTER = "center", e9.CODE = "code", e9.COL = "col", e9.COLGROUP = "colgroup", e9.DD = "dd", e9.DESC = "desc", e9.DETAILS = "details", e9.DIALOG = "dialog", e9.DIR = "dir", e9.DIV = "div", e9.DL = "dl", e9.DT = "dt", e9.EM = "em", e9.EMBED = "embed", e9.FIELDSET = "fieldset", e9.FIGCAPTION = "figcaption", e9.FIGURE = "figure", e9.FONT = "font", e9.FOOTER = "footer", e9.FOREIGN_OBJECT = "foreignObject", e9.FORM = "form", e9.FRAME = "frame", e9.FRAMESET = "frameset", e9.H1 = "h1", e9.H2 = "h2", e9.H3 = "h3", e9.H4 = "h4", e9.H5 = "h5", e9.H6 = "h6", e9.HEAD = "head", e9.HEADER = "header", e9.HGROUP = "hgroup", e9.HR = "hr", e9.HTML = "html", e9.I = "i", e9.IMG = "img", e9.IMAGE = "image", e9.INPUT = "input", e9.IFRAME = "iframe", e9.KEYGEN = "keygen", e9.LABEL = "label", e9.LI = "li", e9.LINK = "link", e9.LISTING = "listing", e9.MAIN = "main", e9.MALIGNMARK = "malignmark", e9.MARQUEE = "marquee", e9.MATH = "math", e9.MENU = "menu", e9.META = "meta", e9.MGLYPH = "mglyph", e9.MI = "mi", e9.MO = "mo", e9.MN = "mn", e9.MS = "ms", e9.MTEXT = "mtext", e9.NAV = "nav", e9.NOBR = "nobr", e9.NOFRAMES = "noframes", e9.NOEMBED = "noembed", e9.NOSCRIPT = "noscript", e9.OBJECT = "object", e9.OL = "ol", e9.OPTGROUP = "optgroup", e9.OPTION = "option", e9.P = "p", e9.PARAM = "param", e9.PLAINTEXT = "plaintext", e9.PRE = "pre", e9.RB = "rb", e9.RP = "rp", e9.RT = "rt", e9.RTC = "rtc", e9.RUBY = "ruby", e9.S = "s", e9.SCRIPT = "script", e9.SECTION = "section", e9.SELECT = "select", e9.SOURCE = "source", e9.SMALL = "small", e9.SPAN = "span", e9.STRIKE = "strike", e9.STRONG = "strong", e9.STYLE = "style", e9.SUB = "sub", e9.SUMMARY = "summary", e9.SUP = "sup", e9.TABLE = "table", e9.TBODY = "tbody", e9.TEMPLATE = "template", e9.TEXTAREA = "textarea", e9.TFOOT = "tfoot", e9.TD = "td", e9.TH = "th", e9.THEAD = "thead", e9.TITLE = "title", e9.TR = "tr", e9.TRACK = "track", e9.TT = "tt", e9.U = "u", e9.UL = "ul", e9.SVG = "svg", e9.VAR = "var", e9.WBR = "wbr", e9.XMP = "xmp";
})(Mo = Mo || (Mo = {})), (function(e9) {
  e9[e9.UNKNOWN = 0] = "UNKNOWN", e9[e9.A = 1] = "A", e9[e9.ADDRESS = 2] = "ADDRESS", e9[e9.ANNOTATION_XML = 3] = "ANNOTATION_XML", e9[e9.APPLET = 4] = "APPLET", e9[e9.AREA = 5] = "AREA", e9[e9.ARTICLE = 6] = "ARTICLE", e9[e9.ASIDE = 7] = "ASIDE", e9[e9.B = 8] = "B", e9[e9.BASE = 9] = "BASE", e9[e9.BASEFONT = 10] = "BASEFONT", e9[e9.BGSOUND = 11] = "BGSOUND", e9[e9.BIG = 12] = "BIG", e9[e9.BLOCKQUOTE = 13] = "BLOCKQUOTE", e9[e9.BODY = 14] = "BODY", e9[e9.BR = 15] = "BR", e9[e9.BUTTON = 16] = "BUTTON", e9[e9.CAPTION = 17] = "CAPTION", e9[e9.CENTER = 18] = "CENTER", e9[e9.CODE = 19] = "CODE", e9[e9.COL = 20] = "COL", e9[e9.COLGROUP = 21] = "COLGROUP", e9[e9.DD = 22] = "DD", e9[e9.DESC = 23] = "DESC", e9[e9.DETAILS = 24] = "DETAILS", e9[e9.DIALOG = 25] = "DIALOG", e9[e9.DIR = 26] = "DIR", e9[e9.DIV = 27] = "DIV", e9[e9.DL = 28] = "DL", e9[e9.DT = 29] = "DT", e9[e9.EM = 30] = "EM", e9[e9.EMBED = 31] = "EMBED", e9[e9.FIELDSET = 32] = "FIELDSET", e9[e9.FIGCAPTION = 33] = "FIGCAPTION", e9[e9.FIGURE = 34] = "FIGURE", e9[e9.FONT = 35] = "FONT", e9[e9.FOOTER = 36] = "FOOTER", e9[e9.FOREIGN_OBJECT = 37] = "FOREIGN_OBJECT", e9[e9.FORM = 38] = "FORM", e9[e9.FRAME = 39] = "FRAME", e9[e9.FRAMESET = 40] = "FRAMESET", e9[e9.H1 = 41] = "H1", e9[e9.H2 = 42] = "H2", e9[e9.H3 = 43] = "H3", e9[e9.H4 = 44] = "H4", e9[e9.H5 = 45] = "H5", e9[e9.H6 = 46] = "H6", e9[e9.HEAD = 47] = "HEAD", e9[e9.HEADER = 48] = "HEADER", e9[e9.HGROUP = 49] = "HGROUP", e9[e9.HR = 50] = "HR", e9[e9.HTML = 51] = "HTML", e9[e9.I = 52] = "I", e9[e9.IMG = 53] = "IMG", e9[e9.IMAGE = 54] = "IMAGE", e9[e9.INPUT = 55] = "INPUT", e9[e9.IFRAME = 56] = "IFRAME", e9[e9.KEYGEN = 57] = "KEYGEN", e9[e9.LABEL = 58] = "LABEL", e9[e9.LI = 59] = "LI", e9[e9.LINK = 60] = "LINK", e9[e9.LISTING = 61] = "LISTING", e9[e9.MAIN = 62] = "MAIN", e9[e9.MALIGNMARK = 63] = "MALIGNMARK", e9[e9.MARQUEE = 64] = "MARQUEE", e9[e9.MATH = 65] = "MATH", e9[e9.MENU = 66] = "MENU", e9[e9.META = 67] = "META", e9[e9.MGLYPH = 68] = "MGLYPH", e9[e9.MI = 69] = "MI", e9[e9.MO = 70] = "MO", e9[e9.MN = 71] = "MN", e9[e9.MS = 72] = "MS", e9[e9.MTEXT = 73] = "MTEXT", e9[e9.NAV = 74] = "NAV", e9[e9.NOBR = 75] = "NOBR", e9[e9.NOFRAMES = 76] = "NOFRAMES", e9[e9.NOEMBED = 77] = "NOEMBED", e9[e9.NOSCRIPT = 78] = "NOSCRIPT", e9[e9.OBJECT = 79] = "OBJECT", e9[e9.OL = 80] = "OL", e9[e9.OPTGROUP = 81] = "OPTGROUP", e9[e9.OPTION = 82] = "OPTION", e9[e9.P = 83] = "P", e9[e9.PARAM = 84] = "PARAM", e9[e9.PLAINTEXT = 85] = "PLAINTEXT", e9[e9.PRE = 86] = "PRE", e9[e9.RB = 87] = "RB", e9[e9.RP = 88] = "RP", e9[e9.RT = 89] = "RT", e9[e9.RTC = 90] = "RTC", e9[e9.RUBY = 91] = "RUBY", e9[e9.S = 92] = "S", e9[e9.SCRIPT = 93] = "SCRIPT", e9[e9.SECTION = 94] = "SECTION", e9[e9.SELECT = 95] = "SELECT", e9[e9.SOURCE = 96] = "SOURCE", e9[e9.SMALL = 97] = "SMALL", e9[e9.SPAN = 98] = "SPAN", e9[e9.STRIKE = 99] = "STRIKE", e9[e9.STRONG = 100] = "STRONG", e9[e9.STYLE = 101] = "STYLE", e9[e9.SUB = 102] = "SUB", e9[e9.SUMMARY = 103] = "SUMMARY", e9[e9.SUP = 104] = "SUP", e9[e9.TABLE = 105] = "TABLE", e9[e9.TBODY = 106] = "TBODY", e9[e9.TEMPLATE = 107] = "TEMPLATE", e9[e9.TEXTAREA = 108] = "TEXTAREA", e9[e9.TFOOT = 109] = "TFOOT", e9[e9.TD = 110] = "TD", e9[e9.TH = 111] = "TH", e9[e9.THEAD = 112] = "THEAD", e9[e9.TITLE = 113] = "TITLE", e9[e9.TR = 114] = "TR", e9[e9.TRACK = 115] = "TRACK", e9[e9.TT = 116] = "TT", e9[e9.U = 117] = "U", e9[e9.UL = 118] = "UL", e9[e9.SVG = 119] = "SVG", e9[e9.VAR = 120] = "VAR", e9[e9.WBR = 121] = "WBR", e9[e9.XMP = 122] = "XMP";
})(Po = Po || (Po = {}));
var Bo = /* @__PURE__ */ new Map([[Mo.A, Po.A], [Mo.ADDRESS, Po.ADDRESS], [Mo.ANNOTATION_XML, Po.ANNOTATION_XML], [Mo.APPLET, Po.APPLET], [Mo.AREA, Po.AREA], [Mo.ARTICLE, Po.ARTICLE], [Mo.ASIDE, Po.ASIDE], [Mo.B, Po.B], [Mo.BASE, Po.BASE], [Mo.BASEFONT, Po.BASEFONT], [Mo.BGSOUND, Po.BGSOUND], [Mo.BIG, Po.BIG], [Mo.BLOCKQUOTE, Po.BLOCKQUOTE], [Mo.BODY, Po.BODY], [Mo.BR, Po.BR], [Mo.BUTTON, Po.BUTTON], [Mo.CAPTION, Po.CAPTION], [Mo.CENTER, Po.CENTER], [Mo.CODE, Po.CODE], [Mo.COL, Po.COL], [Mo.COLGROUP, Po.COLGROUP], [Mo.DD, Po.DD], [Mo.DESC, Po.DESC], [Mo.DETAILS, Po.DETAILS], [Mo.DIALOG, Po.DIALOG], [Mo.DIR, Po.DIR], [Mo.DIV, Po.DIV], [Mo.DL, Po.DL], [Mo.DT, Po.DT], [Mo.EM, Po.EM], [Mo.EMBED, Po.EMBED], [Mo.FIELDSET, Po.FIELDSET], [Mo.FIGCAPTION, Po.FIGCAPTION], [Mo.FIGURE, Po.FIGURE], [Mo.FONT, Po.FONT], [Mo.FOOTER, Po.FOOTER], [Mo.FOREIGN_OBJECT, Po.FOREIGN_OBJECT], [Mo.FORM, Po.FORM], [Mo.FRAME, Po.FRAME], [Mo.FRAMESET, Po.FRAMESET], [Mo.H1, Po.H1], [Mo.H2, Po.H2], [Mo.H3, Po.H3], [Mo.H4, Po.H4], [Mo.H5, Po.H5], [Mo.H6, Po.H6], [Mo.HEAD, Po.HEAD], [Mo.HEADER, Po.HEADER], [Mo.HGROUP, Po.HGROUP], [Mo.HR, Po.HR], [Mo.HTML, Po.HTML], [Mo.I, Po.I], [Mo.IMG, Po.IMG], [Mo.IMAGE, Po.IMAGE], [Mo.INPUT, Po.INPUT], [Mo.IFRAME, Po.IFRAME], [Mo.KEYGEN, Po.KEYGEN], [Mo.LABEL, Po.LABEL], [Mo.LI, Po.LI], [Mo.LINK, Po.LINK], [Mo.LISTING, Po.LISTING], [Mo.MAIN, Po.MAIN], [Mo.MALIGNMARK, Po.MALIGNMARK], [Mo.MARQUEE, Po.MARQUEE], [Mo.MATH, Po.MATH], [Mo.MENU, Po.MENU], [Mo.META, Po.META], [Mo.MGLYPH, Po.MGLYPH], [Mo.MI, Po.MI], [Mo.MO, Po.MO], [Mo.MN, Po.MN], [Mo.MS, Po.MS], [Mo.MTEXT, Po.MTEXT], [Mo.NAV, Po.NAV], [Mo.NOBR, Po.NOBR], [Mo.NOFRAMES, Po.NOFRAMES], [Mo.NOEMBED, Po.NOEMBED], [Mo.NOSCRIPT, Po.NOSCRIPT], [Mo.OBJECT, Po.OBJECT], [Mo.OL, Po.OL], [Mo.OPTGROUP, Po.OPTGROUP], [Mo.OPTION, Po.OPTION], [Mo.P, Po.P], [Mo.PARAM, Po.PARAM], [Mo.PLAINTEXT, Po.PLAINTEXT], [Mo.PRE, Po.PRE], [Mo.RB, Po.RB], [Mo.RP, Po.RP], [Mo.RT, Po.RT], [Mo.RTC, Po.RTC], [Mo.RUBY, Po.RUBY], [Mo.S, Po.S], [Mo.SCRIPT, Po.SCRIPT], [Mo.SECTION, Po.SECTION], [Mo.SELECT, Po.SELECT], [Mo.SOURCE, Po.SOURCE], [Mo.SMALL, Po.SMALL], [Mo.SPAN, Po.SPAN], [Mo.STRIKE, Po.STRIKE], [Mo.STRONG, Po.STRONG], [Mo.STYLE, Po.STYLE], [Mo.SUB, Po.SUB], [Mo.SUMMARY, Po.SUMMARY], [Mo.SUP, Po.SUP], [Mo.TABLE, Po.TABLE], [Mo.TBODY, Po.TBODY], [Mo.TEMPLATE, Po.TEMPLATE], [Mo.TEXTAREA, Po.TEXTAREA], [Mo.TFOOT, Po.TFOOT], [Mo.TD, Po.TD], [Mo.TH, Po.TH], [Mo.THEAD, Po.THEAD], [Mo.TITLE, Po.TITLE], [Mo.TR, Po.TR], [Mo.TRACK, Po.TRACK], [Mo.TT, Po.TT], [Mo.U, Po.U], [Mo.UL, Po.UL], [Mo.SVG, Po.SVG], [Mo.VAR, Po.VAR], [Mo.WBR, Po.WBR], [Mo.XMP, Po.XMP]]);
function Fo(e9) {
  var t3;
  return null !== (t3 = Bo.get(e9)) && void 0 !== t3 ? t3 : Po.UNKNOWN;
}
var Uo = Po;
var Ho = { [vo.HTML]: /* @__PURE__ */ new Set([Uo.ADDRESS, Uo.APPLET, Uo.AREA, Uo.ARTICLE, Uo.ASIDE, Uo.BASE, Uo.BASEFONT, Uo.BGSOUND, Uo.BLOCKQUOTE, Uo.BODY, Uo.BR, Uo.BUTTON, Uo.CAPTION, Uo.CENTER, Uo.COL, Uo.COLGROUP, Uo.DD, Uo.DETAILS, Uo.DIR, Uo.DIV, Uo.DL, Uo.DT, Uo.EMBED, Uo.FIELDSET, Uo.FIGCAPTION, Uo.FIGURE, Uo.FOOTER, Uo.FORM, Uo.FRAME, Uo.FRAMESET, Uo.H1, Uo.H2, Uo.H3, Uo.H4, Uo.H5, Uo.H6, Uo.HEAD, Uo.HEADER, Uo.HGROUP, Uo.HR, Uo.HTML, Uo.IFRAME, Uo.IMG, Uo.INPUT, Uo.LI, Uo.LINK, Uo.LISTING, Uo.MAIN, Uo.MARQUEE, Uo.MENU, Uo.META, Uo.NAV, Uo.NOEMBED, Uo.NOFRAMES, Uo.NOSCRIPT, Uo.OBJECT, Uo.OL, Uo.P, Uo.PARAM, Uo.PLAINTEXT, Uo.PRE, Uo.SCRIPT, Uo.SECTION, Uo.SELECT, Uo.SOURCE, Uo.STYLE, Uo.SUMMARY, Uo.TABLE, Uo.TBODY, Uo.TD, Uo.TEMPLATE, Uo.TEXTAREA, Uo.TFOOT, Uo.TH, Uo.THEAD, Uo.TITLE, Uo.TR, Uo.TRACK, Uo.UL, Uo.WBR, Uo.XMP]), [vo.MATHML]: /* @__PURE__ */ new Set([Uo.MI, Uo.MO, Uo.MN, Uo.MS, Uo.MTEXT, Uo.ANNOTATION_XML]), [vo.SVG]: /* @__PURE__ */ new Set([Uo.TITLE, Uo.FOREIGN_OBJECT, Uo.DESC]), [vo.XLINK]: /* @__PURE__ */ new Set(), [vo.XML]: /* @__PURE__ */ new Set(), [vo.XMLNS]: /* @__PURE__ */ new Set() };
function Go(e9) {
  return e9 === Uo.H1 || e9 === Uo.H2 || e9 === Uo.H3 || e9 === Uo.H4 || e9 === Uo.H5 || e9 === Uo.H6;
}
var Yo = /* @__PURE__ */ new Set([Mo.STYLE, Mo.SCRIPT, Mo.XMP, Mo.IFRAME, Mo.NOEMBED, Mo.NOFRAMES, Mo.PLAINTEXT]);
var qo = /* @__PURE__ */ new Map([[128, 8364], [130, 8218], [131, 402], [132, 8222], [133, 8230], [134, 8224], [135, 8225], [136, 710], [137, 8240], [138, 352], [139, 8249], [140, 338], [142, 381], [145, 8216], [146, 8217], [147, 8220], [148, 8221], [149, 8226], [150, 8211], [151, 8212], [152, 732], [153, 8482], [154, 353], [155, 8250], [156, 339], [158, 382], [159, 376]]);
var Ko;
!(function(e9) {
  e9[e9.DATA = 0] = "DATA", e9[e9.RCDATA = 1] = "RCDATA", e9[e9.RAWTEXT = 2] = "RAWTEXT", e9[e9.SCRIPT_DATA = 3] = "SCRIPT_DATA", e9[e9.PLAINTEXT = 4] = "PLAINTEXT", e9[e9.TAG_OPEN = 5] = "TAG_OPEN", e9[e9.END_TAG_OPEN = 6] = "END_TAG_OPEN", e9[e9.TAG_NAME = 7] = "TAG_NAME", e9[e9.RCDATA_LESS_THAN_SIGN = 8] = "RCDATA_LESS_THAN_SIGN", e9[e9.RCDATA_END_TAG_OPEN = 9] = "RCDATA_END_TAG_OPEN", e9[e9.RCDATA_END_TAG_NAME = 10] = "RCDATA_END_TAG_NAME", e9[e9.RAWTEXT_LESS_THAN_SIGN = 11] = "RAWTEXT_LESS_THAN_SIGN", e9[e9.RAWTEXT_END_TAG_OPEN = 12] = "RAWTEXT_END_TAG_OPEN", e9[e9.RAWTEXT_END_TAG_NAME = 13] = "RAWTEXT_END_TAG_NAME", e9[e9.SCRIPT_DATA_LESS_THAN_SIGN = 14] = "SCRIPT_DATA_LESS_THAN_SIGN", e9[e9.SCRIPT_DATA_END_TAG_OPEN = 15] = "SCRIPT_DATA_END_TAG_OPEN", e9[e9.SCRIPT_DATA_END_TAG_NAME = 16] = "SCRIPT_DATA_END_TAG_NAME", e9[e9.SCRIPT_DATA_ESCAPE_START = 17] = "SCRIPT_DATA_ESCAPE_START", e9[e9.SCRIPT_DATA_ESCAPE_START_DASH = 18] = "SCRIPT_DATA_ESCAPE_START_DASH", e9[e9.SCRIPT_DATA_ESCAPED = 19] = "SCRIPT_DATA_ESCAPED", e9[e9.SCRIPT_DATA_ESCAPED_DASH = 20] = "SCRIPT_DATA_ESCAPED_DASH", e9[e9.SCRIPT_DATA_ESCAPED_DASH_DASH = 21] = "SCRIPT_DATA_ESCAPED_DASH_DASH", e9[e9.SCRIPT_DATA_ESCAPED_LESS_THAN_SIGN = 22] = "SCRIPT_DATA_ESCAPED_LESS_THAN_SIGN", e9[e9.SCRIPT_DATA_ESCAPED_END_TAG_OPEN = 23] = "SCRIPT_DATA_ESCAPED_END_TAG_OPEN", e9[e9.SCRIPT_DATA_ESCAPED_END_TAG_NAME = 24] = "SCRIPT_DATA_ESCAPED_END_TAG_NAME", e9[e9.SCRIPT_DATA_DOUBLE_ESCAPE_START = 25] = "SCRIPT_DATA_DOUBLE_ESCAPE_START", e9[e9.SCRIPT_DATA_DOUBLE_ESCAPED = 26] = "SCRIPT_DATA_DOUBLE_ESCAPED", e9[e9.SCRIPT_DATA_DOUBLE_ESCAPED_DASH = 27] = "SCRIPT_DATA_DOUBLE_ESCAPED_DASH", e9[e9.SCRIPT_DATA_DOUBLE_ESCAPED_DASH_DASH = 28] = "SCRIPT_DATA_DOUBLE_ESCAPED_DASH_DASH", e9[e9.SCRIPT_DATA_DOUBLE_ESCAPED_LESS_THAN_SIGN = 29] = "SCRIPT_DATA_DOUBLE_ESCAPED_LESS_THAN_SIGN", e9[e9.SCRIPT_DATA_DOUBLE_ESCAPE_END = 30] = "SCRIPT_DATA_DOUBLE_ESCAPE_END", e9[e9.BEFORE_ATTRIBUTE_NAME = 31] = "BEFORE_ATTRIBUTE_NAME", e9[e9.ATTRIBUTE_NAME = 32] = "ATTRIBUTE_NAME", e9[e9.AFTER_ATTRIBUTE_NAME = 33] = "AFTER_ATTRIBUTE_NAME", e9[e9.BEFORE_ATTRIBUTE_VALUE = 34] = "BEFORE_ATTRIBUTE_VALUE", e9[e9.ATTRIBUTE_VALUE_DOUBLE_QUOTED = 35] = "ATTRIBUTE_VALUE_DOUBLE_QUOTED", e9[e9.ATTRIBUTE_VALUE_SINGLE_QUOTED = 36] = "ATTRIBUTE_VALUE_SINGLE_QUOTED", e9[e9.ATTRIBUTE_VALUE_UNQUOTED = 37] = "ATTRIBUTE_VALUE_UNQUOTED", e9[e9.AFTER_ATTRIBUTE_VALUE_QUOTED = 38] = "AFTER_ATTRIBUTE_VALUE_QUOTED", e9[e9.SELF_CLOSING_START_TAG = 39] = "SELF_CLOSING_START_TAG", e9[e9.BOGUS_COMMENT = 40] = "BOGUS_COMMENT", e9[e9.MARKUP_DECLARATION_OPEN = 41] = "MARKUP_DECLARATION_OPEN", e9[e9.COMMENT_START = 42] = "COMMENT_START", e9[e9.COMMENT_START_DASH = 43] = "COMMENT_START_DASH", e9[e9.COMMENT = 44] = "COMMENT", e9[e9.COMMENT_LESS_THAN_SIGN = 45] = "COMMENT_LESS_THAN_SIGN", e9[e9.COMMENT_LESS_THAN_SIGN_BANG = 46] = "COMMENT_LESS_THAN_SIGN_BANG", e9[e9.COMMENT_LESS_THAN_SIGN_BANG_DASH = 47] = "COMMENT_LESS_THAN_SIGN_BANG_DASH", e9[e9.COMMENT_LESS_THAN_SIGN_BANG_DASH_DASH = 48] = "COMMENT_LESS_THAN_SIGN_BANG_DASH_DASH", e9[e9.COMMENT_END_DASH = 49] = "COMMENT_END_DASH", e9[e9.COMMENT_END = 50] = "COMMENT_END", e9[e9.COMMENT_END_BANG = 51] = "COMMENT_END_BANG", e9[e9.DOCTYPE = 52] = "DOCTYPE", e9[e9.BEFORE_DOCTYPE_NAME = 53] = "BEFORE_DOCTYPE_NAME", e9[e9.DOCTYPE_NAME = 54] = "DOCTYPE_NAME", e9[e9.AFTER_DOCTYPE_NAME = 55] = "AFTER_DOCTYPE_NAME", e9[e9.AFTER_DOCTYPE_PUBLIC_KEYWORD = 56] = "AFTER_DOCTYPE_PUBLIC_KEYWORD", e9[e9.BEFORE_DOCTYPE_PUBLIC_IDENTIFIER = 57] = "BEFORE_DOCTYPE_PUBLIC_IDENTIFIER", e9[e9.DOCTYPE_PUBLIC_IDENTIFIER_DOUBLE_QUOTED = 58] = "DOCTYPE_PUBLIC_IDENTIFIER_DOUBLE_QUOTED", e9[e9.DOCTYPE_PUBLIC_IDENTIFIER_SINGLE_QUOTED = 59] = "DOCTYPE_PUBLIC_IDENTIFIER_SINGLE_QUOTED", e9[e9.AFTER_DOCTYPE_PUBLIC_IDENTIFIER = 60] = "AFTER_DOCTYPE_PUBLIC_IDENTIFIER", e9[e9.BETWEEN_DOCTYPE_PUBLIC_AND_SYSTEM_IDENTIFIERS = 61] = "BETWEEN_DOCTYPE_PUBLIC_AND_SYSTEM_IDENTIFIERS", e9[e9.AFTER_DOCTYPE_SYSTEM_KEYWORD = 62] = "AFTER_DOCTYPE_SYSTEM_KEYWORD", e9[e9.BEFORE_DOCTYPE_SYSTEM_IDENTIFIER = 63] = "BEFORE_DOCTYPE_SYSTEM_IDENTIFIER", e9[e9.DOCTYPE_SYSTEM_IDENTIFIER_DOUBLE_QUOTED = 64] = "DOCTYPE_SYSTEM_IDENTIFIER_DOUBLE_QUOTED", e9[e9.DOCTYPE_SYSTEM_IDENTIFIER_SINGLE_QUOTED = 65] = "DOCTYPE_SYSTEM_IDENTIFIER_SINGLE_QUOTED", e9[e9.AFTER_DOCTYPE_SYSTEM_IDENTIFIER = 66] = "AFTER_DOCTYPE_SYSTEM_IDENTIFIER", e9[e9.BOGUS_DOCTYPE = 67] = "BOGUS_DOCTYPE", e9[e9.CDATA_SECTION = 68] = "CDATA_SECTION", e9[e9.CDATA_SECTION_BRACKET = 69] = "CDATA_SECTION_BRACKET", e9[e9.CDATA_SECTION_END = 70] = "CDATA_SECTION_END", e9[e9.CHARACTER_REFERENCE = 71] = "CHARACTER_REFERENCE", e9[e9.NAMED_CHARACTER_REFERENCE = 72] = "NAMED_CHARACTER_REFERENCE", e9[e9.AMBIGUOUS_AMPERSAND = 73] = "AMBIGUOUS_AMPERSAND", e9[e9.NUMERIC_CHARACTER_REFERENCE = 74] = "NUMERIC_CHARACTER_REFERENCE", e9[e9.HEXADEMICAL_CHARACTER_REFERENCE_START = 75] = "HEXADEMICAL_CHARACTER_REFERENCE_START", e9[e9.HEXADEMICAL_CHARACTER_REFERENCE = 76] = "HEXADEMICAL_CHARACTER_REFERENCE", e9[e9.DECIMAL_CHARACTER_REFERENCE = 77] = "DECIMAL_CHARACTER_REFERENCE", e9[e9.NUMERIC_CHARACTER_REFERENCE_END = 78] = "NUMERIC_CHARACTER_REFERENCE_END";
})(Ko || (Ko = {}));
var jo = { DATA: Ko.DATA, RCDATA: Ko.RCDATA, RAWTEXT: Ko.RAWTEXT, SCRIPT_DATA: Ko.SCRIPT_DATA, PLAINTEXT: Ko.PLAINTEXT, CDATA_SECTION: Ko.CDATA_SECTION };
function Vo(e9) {
  return e9 >= io.DIGIT_0 && e9 <= io.DIGIT_9;
}
function Wo(e9) {
  return e9 >= io.LATIN_CAPITAL_A && e9 <= io.LATIN_CAPITAL_Z;
}
function Qo(e9) {
  return (function(e10) {
    return e10 >= io.LATIN_SMALL_A && e10 <= io.LATIN_SMALL_Z;
  })(e9) || Wo(e9);
}
function Xo(e9) {
  return Qo(e9) || Vo(e9);
}
function $o(e9) {
  return e9 >= io.LATIN_CAPITAL_A && e9 <= io.LATIN_CAPITAL_F;
}
function zo(e9) {
  return e9 >= io.LATIN_SMALL_A && e9 <= io.LATIN_SMALL_F;
}
function Jo(e9) {
  return e9 + 32;
}
function Zo(e9) {
  return e9 === io.SPACE || e9 === io.LINE_FEED || e9 === io.TABULATION || e9 === io.FORM_FEED;
}
function ec(e9) {
  return Zo(e9) || e9 === io.SOLIDUS || e9 === io.GREATER_THAN_SIGN;
}
var tc = class {
  constructor(e9, t3) {
    this.options = e9, this.handler = t3, this.paused = false, this.inLoop = false, this.inForeignNode = false, this.lastStartTagName = "", this.active = false, this.state = Ko.DATA, this.returnState = Ko.DATA, this.charRefCode = -1, this.consumedAfterSnapshot = -1, this.currentCharacterToken = null, this.currentToken = null, this.currentAttr = { name: "", value: "" }, this.preprocessor = new mo(t3), this.currentLocation = this.getCurrentLocation(-1);
  }
  _err(e9) {
    var t3, n2;
    null === (n2 = (t3 = this.handler).onParseError) || void 0 === n2 || n2.call(t3, this.preprocessor.getError(e9));
  }
  getCurrentLocation(e9) {
    return this.options.sourceCodeLocationInfo ? { startLine: this.preprocessor.line, startCol: this.preprocessor.col - e9, startOffset: this.preprocessor.offset - e9, endLine: -1, endCol: -1, endOffset: -1 } : null;
  }
  _runParsingLoop() {
    if (!this.inLoop) {
      for (this.inLoop = true; this.active && !this.paused; ) {
        this.consumedAfterSnapshot = 0;
        const e9 = this._consume();
        this._ensureHibernation() || this._callState(e9);
      }
      this.inLoop = false;
    }
  }
  pause() {
    this.paused = true;
  }
  resume(e9) {
    if (!this.paused) throw new Error("Parser was already resumed");
    this.paused = false, this.inLoop || (this._runParsingLoop(), this.paused || null == e9 || e9());
  }
  write(e9, t3, n2) {
    this.active = true, this.preprocessor.write(e9, t3), this._runParsingLoop(), this.paused || null == n2 || n2();
  }
  insertHtmlAtCurrentPos(e9) {
    this.active = true, this.preprocessor.insertHtmlAtCurrentPos(e9), this._runParsingLoop();
  }
  _ensureHibernation() {
    return !!this.preprocessor.endOfChunkHit && (this._unconsume(this.consumedAfterSnapshot), this.active = false, true);
  }
  _consume() {
    return this.consumedAfterSnapshot++, this.preprocessor.advance();
  }
  _unconsume(e9) {
    this.consumedAfterSnapshot -= e9, this.preprocessor.retreat(e9);
  }
  _reconsumeInState(e9, t3) {
    this.state = e9, this._callState(t3);
  }
  _advanceBy(e9) {
    this.consumedAfterSnapshot += e9;
    for (let t3 = 0; t3 < e9; t3++) this.preprocessor.advance();
  }
  _consumeSequenceIfMatch(e9, t3) {
    return !!this.preprocessor.startsWith(e9, t3) && (this._advanceBy(e9.length - 1), true);
  }
  _createStartTagToken() {
    this.currentToken = { type: To.START_TAG, tagName: "", tagID: Po.UNKNOWN, selfClosing: false, ackSelfClosing: false, attrs: [], location: this.getCurrentLocation(1) };
  }
  _createEndTagToken() {
    this.currentToken = { type: To.END_TAG, tagName: "", tagID: Po.UNKNOWN, selfClosing: false, ackSelfClosing: false, attrs: [], location: this.getCurrentLocation(2) };
  }
  _createCommentToken(e9) {
    this.currentToken = { type: To.COMMENT, data: "", location: this.getCurrentLocation(e9) };
  }
  _createDoctypeToken(e9) {
    this.currentToken = { type: To.DOCTYPE, name: e9, forceQuirks: false, publicId: null, systemId: null, location: this.currentLocation };
  }
  _createCharacterToken(e9, t3) {
    this.currentCharacterToken = { type: e9, chars: t3, location: this.currentLocation };
  }
  _createAttr(e9) {
    this.currentAttr = { name: e9, value: "" }, this.currentLocation = this.getCurrentLocation(0);
  }
  _leaveAttrName() {
    var e9, t3;
    const n2 = this.currentToken;
    if (null === _o(n2, this.currentAttr.name)) {
      if (n2.attrs.push(this.currentAttr), n2.location && this.currentLocation) {
        (null !== (e9 = (t3 = n2.location).attrs) && void 0 !== e9 ? e9 : t3.attrs = /* @__PURE__ */ Object.create(null))[this.currentAttr.name] = this.currentLocation, this._leaveAttrValue();
      }
    } else this._err(Eo.duplicateAttribute);
  }
  _leaveAttrValue() {
    this.currentLocation && (this.currentLocation.endLine = this.preprocessor.line, this.currentLocation.endCol = this.preprocessor.col, this.currentLocation.endOffset = this.preprocessor.offset);
  }
  prepareToken(e9) {
    this._emitCurrentCharacterToken(e9.location), this.currentToken = null, e9.location && (e9.location.endLine = this.preprocessor.line, e9.location.endCol = this.preprocessor.col + 1, e9.location.endOffset = this.preprocessor.offset + 1), this.currentLocation = this.getCurrentLocation(-1);
  }
  emitCurrentTagToken() {
    const e9 = this.currentToken;
    this.prepareToken(e9), e9.tagID = Fo(e9.tagName), e9.type === To.START_TAG ? (this.lastStartTagName = e9.tagName, this.handler.onStartTag(e9)) : (e9.attrs.length > 0 && this._err(Eo.endTagWithAttributes), e9.selfClosing && this._err(Eo.endTagWithTrailingSolidus), this.handler.onEndTag(e9)), this.preprocessor.dropParsedChunk();
  }
  emitCurrentComment(e9) {
    this.prepareToken(e9), this.handler.onComment(e9), this.preprocessor.dropParsedChunk();
  }
  emitCurrentDoctype(e9) {
    this.prepareToken(e9), this.handler.onDoctype(e9), this.preprocessor.dropParsedChunk();
  }
  _emitCurrentCharacterToken(e9) {
    if (this.currentCharacterToken) {
      switch (e9 && this.currentCharacterToken.location && (this.currentCharacterToken.location.endLine = e9.startLine, this.currentCharacterToken.location.endCol = e9.startCol, this.currentCharacterToken.location.endOffset = e9.startOffset), this.currentCharacterToken.type) {
        case To.CHARACTER:
          this.handler.onCharacter(this.currentCharacterToken);
          break;
        case To.NULL_CHARACTER:
          this.handler.onNullCharacter(this.currentCharacterToken);
          break;
        case To.WHITESPACE_CHARACTER:
          this.handler.onWhitespaceCharacter(this.currentCharacterToken);
      }
      this.currentCharacterToken = null;
    }
  }
  _emitEOFToken() {
    const e9 = this.getCurrentLocation(0);
    e9 && (e9.endLine = e9.startLine, e9.endCol = e9.startCol, e9.endOffset = e9.startOffset), this._emitCurrentCharacterToken(e9), this.handler.onEof({ type: To.EOF, location: e9 }), this.active = false;
  }
  _appendCharToCurrentCharacterToken(e9, t3) {
    if (this.currentCharacterToken) {
      if (this.currentCharacterToken.type === e9) return void (this.currentCharacterToken.chars += t3);
      this.currentLocation = this.getCurrentLocation(0), this._emitCurrentCharacterToken(this.currentLocation), this.preprocessor.dropParsedChunk();
    }
    this._createCharacterToken(e9, t3);
  }
  _emitCodePoint(e9) {
    const t3 = Zo(e9) ? To.WHITESPACE_CHARACTER : e9 === io.NULL ? To.NULL_CHARACTER : To.CHARACTER;
    this._appendCharToCurrentCharacterToken(t3, String.fromCodePoint(e9));
  }
  _emitChars(e9) {
    this._appendCharToCurrentCharacterToken(To.CHARACTER, e9);
  }
  _matchNamedCharacterReference(e9) {
    let t3 = null, n2 = 0, r2 = false;
    for (let s2 = 0, a2 = wo[0]; s2 >= 0 && (s2 = Oo(wo, a2, s2 + 1, e9), !(s2 < 0)); e9 = this._consume()) {
      n2 += 1, a2 = wo[s2];
      const o2 = a2 & yo.VALUE_LENGTH;
      if (o2) {
        const a3 = (o2 >> 14) - 1;
        if (e9 !== io.SEMICOLON && this._isCharacterReferenceInAttribute() && ((i2 = this.preprocessor.peek(1)) === io.EQUALS_SIGN || Xo(i2)) ? (t3 = [io.AMPERSAND], s2 += a3) : (t3 = 0 === a3 ? [wo[s2] & ~yo.VALUE_LENGTH] : 1 === a3 ? [wo[++s2]] : [wo[++s2], wo[++s2]], n2 = 0, r2 = e9 !== io.SEMICOLON), 0 === a3) {
          this._consume();
          break;
        }
      }
    }
    var i2;
    return this._unconsume(n2), r2 && !this.preprocessor.endOfChunkHit && this._err(Eo.missingSemicolonAfterCharacterReference), this._unconsume(1), t3;
  }
  _isCharacterReferenceInAttribute() {
    return this.returnState === Ko.ATTRIBUTE_VALUE_DOUBLE_QUOTED || this.returnState === Ko.ATTRIBUTE_VALUE_SINGLE_QUOTED || this.returnState === Ko.ATTRIBUTE_VALUE_UNQUOTED;
  }
  _flushCodePointConsumedAsCharacterReference(e9) {
    this._isCharacterReferenceInAttribute() ? this.currentAttr.value += String.fromCodePoint(e9) : this._emitCodePoint(e9);
  }
  _callState(e9) {
    switch (this.state) {
      case Ko.DATA:
        this._stateData(e9);
        break;
      case Ko.RCDATA:
        this._stateRcdata(e9);
        break;
      case Ko.RAWTEXT:
        this._stateRawtext(e9);
        break;
      case Ko.SCRIPT_DATA:
        this._stateScriptData(e9);
        break;
      case Ko.PLAINTEXT:
        this._statePlaintext(e9);
        break;
      case Ko.TAG_OPEN:
        this._stateTagOpen(e9);
        break;
      case Ko.END_TAG_OPEN:
        this._stateEndTagOpen(e9);
        break;
      case Ko.TAG_NAME:
        this._stateTagName(e9);
        break;
      case Ko.RCDATA_LESS_THAN_SIGN:
        this._stateRcdataLessThanSign(e9);
        break;
      case Ko.RCDATA_END_TAG_OPEN:
        this._stateRcdataEndTagOpen(e9);
        break;
      case Ko.RCDATA_END_TAG_NAME:
        this._stateRcdataEndTagName(e9);
        break;
      case Ko.RAWTEXT_LESS_THAN_SIGN:
        this._stateRawtextLessThanSign(e9);
        break;
      case Ko.RAWTEXT_END_TAG_OPEN:
        this._stateRawtextEndTagOpen(e9);
        break;
      case Ko.RAWTEXT_END_TAG_NAME:
        this._stateRawtextEndTagName(e9);
        break;
      case Ko.SCRIPT_DATA_LESS_THAN_SIGN:
        this._stateScriptDataLessThanSign(e9);
        break;
      case Ko.SCRIPT_DATA_END_TAG_OPEN:
        this._stateScriptDataEndTagOpen(e9);
        break;
      case Ko.SCRIPT_DATA_END_TAG_NAME:
        this._stateScriptDataEndTagName(e9);
        break;
      case Ko.SCRIPT_DATA_ESCAPE_START:
        this._stateScriptDataEscapeStart(e9);
        break;
      case Ko.SCRIPT_DATA_ESCAPE_START_DASH:
        this._stateScriptDataEscapeStartDash(e9);
        break;
      case Ko.SCRIPT_DATA_ESCAPED:
        this._stateScriptDataEscaped(e9);
        break;
      case Ko.SCRIPT_DATA_ESCAPED_DASH:
        this._stateScriptDataEscapedDash(e9);
        break;
      case Ko.SCRIPT_DATA_ESCAPED_DASH_DASH:
        this._stateScriptDataEscapedDashDash(e9);
        break;
      case Ko.SCRIPT_DATA_ESCAPED_LESS_THAN_SIGN:
        this._stateScriptDataEscapedLessThanSign(e9);
        break;
      case Ko.SCRIPT_DATA_ESCAPED_END_TAG_OPEN:
        this._stateScriptDataEscapedEndTagOpen(e9);
        break;
      case Ko.SCRIPT_DATA_ESCAPED_END_TAG_NAME:
        this._stateScriptDataEscapedEndTagName(e9);
        break;
      case Ko.SCRIPT_DATA_DOUBLE_ESCAPE_START:
        this._stateScriptDataDoubleEscapeStart(e9);
        break;
      case Ko.SCRIPT_DATA_DOUBLE_ESCAPED:
        this._stateScriptDataDoubleEscaped(e9);
        break;
      case Ko.SCRIPT_DATA_DOUBLE_ESCAPED_DASH:
        this._stateScriptDataDoubleEscapedDash(e9);
        break;
      case Ko.SCRIPT_DATA_DOUBLE_ESCAPED_DASH_DASH:
        this._stateScriptDataDoubleEscapedDashDash(e9);
        break;
      case Ko.SCRIPT_DATA_DOUBLE_ESCAPED_LESS_THAN_SIGN:
        this._stateScriptDataDoubleEscapedLessThanSign(e9);
        break;
      case Ko.SCRIPT_DATA_DOUBLE_ESCAPE_END:
        this._stateScriptDataDoubleEscapeEnd(e9);
        break;
      case Ko.BEFORE_ATTRIBUTE_NAME:
        this._stateBeforeAttributeName(e9);
        break;
      case Ko.ATTRIBUTE_NAME:
        this._stateAttributeName(e9);
        break;
      case Ko.AFTER_ATTRIBUTE_NAME:
        this._stateAfterAttributeName(e9);
        break;
      case Ko.BEFORE_ATTRIBUTE_VALUE:
        this._stateBeforeAttributeValue(e9);
        break;
      case Ko.ATTRIBUTE_VALUE_DOUBLE_QUOTED:
        this._stateAttributeValueDoubleQuoted(e9);
        break;
      case Ko.ATTRIBUTE_VALUE_SINGLE_QUOTED:
        this._stateAttributeValueSingleQuoted(e9);
        break;
      case Ko.ATTRIBUTE_VALUE_UNQUOTED:
        this._stateAttributeValueUnquoted(e9);
        break;
      case Ko.AFTER_ATTRIBUTE_VALUE_QUOTED:
        this._stateAfterAttributeValueQuoted(e9);
        break;
      case Ko.SELF_CLOSING_START_TAG:
        this._stateSelfClosingStartTag(e9);
        break;
      case Ko.BOGUS_COMMENT:
        this._stateBogusComment(e9);
        break;
      case Ko.MARKUP_DECLARATION_OPEN:
        this._stateMarkupDeclarationOpen(e9);
        break;
      case Ko.COMMENT_START:
        this._stateCommentStart(e9);
        break;
      case Ko.COMMENT_START_DASH:
        this._stateCommentStartDash(e9);
        break;
      case Ko.COMMENT:
        this._stateComment(e9);
        break;
      case Ko.COMMENT_LESS_THAN_SIGN:
        this._stateCommentLessThanSign(e9);
        break;
      case Ko.COMMENT_LESS_THAN_SIGN_BANG:
        this._stateCommentLessThanSignBang(e9);
        break;
      case Ko.COMMENT_LESS_THAN_SIGN_BANG_DASH:
        this._stateCommentLessThanSignBangDash(e9);
        break;
      case Ko.COMMENT_LESS_THAN_SIGN_BANG_DASH_DASH:
        this._stateCommentLessThanSignBangDashDash(e9);
        break;
      case Ko.COMMENT_END_DASH:
        this._stateCommentEndDash(e9);
        break;
      case Ko.COMMENT_END:
        this._stateCommentEnd(e9);
        break;
      case Ko.COMMENT_END_BANG:
        this._stateCommentEndBang(e9);
        break;
      case Ko.DOCTYPE:
        this._stateDoctype(e9);
        break;
      case Ko.BEFORE_DOCTYPE_NAME:
        this._stateBeforeDoctypeName(e9);
        break;
      case Ko.DOCTYPE_NAME:
        this._stateDoctypeName(e9);
        break;
      case Ko.AFTER_DOCTYPE_NAME:
        this._stateAfterDoctypeName(e9);
        break;
      case Ko.AFTER_DOCTYPE_PUBLIC_KEYWORD:
        this._stateAfterDoctypePublicKeyword(e9);
        break;
      case Ko.BEFORE_DOCTYPE_PUBLIC_IDENTIFIER:
        this._stateBeforeDoctypePublicIdentifier(e9);
        break;
      case Ko.DOCTYPE_PUBLIC_IDENTIFIER_DOUBLE_QUOTED:
        this._stateDoctypePublicIdentifierDoubleQuoted(e9);
        break;
      case Ko.DOCTYPE_PUBLIC_IDENTIFIER_SINGLE_QUOTED:
        this._stateDoctypePublicIdentifierSingleQuoted(e9);
        break;
      case Ko.AFTER_DOCTYPE_PUBLIC_IDENTIFIER:
        this._stateAfterDoctypePublicIdentifier(e9);
        break;
      case Ko.BETWEEN_DOCTYPE_PUBLIC_AND_SYSTEM_IDENTIFIERS:
        this._stateBetweenDoctypePublicAndSystemIdentifiers(e9);
        break;
      case Ko.AFTER_DOCTYPE_SYSTEM_KEYWORD:
        this._stateAfterDoctypeSystemKeyword(e9);
        break;
      case Ko.BEFORE_DOCTYPE_SYSTEM_IDENTIFIER:
        this._stateBeforeDoctypeSystemIdentifier(e9);
        break;
      case Ko.DOCTYPE_SYSTEM_IDENTIFIER_DOUBLE_QUOTED:
        this._stateDoctypeSystemIdentifierDoubleQuoted(e9);
        break;
      case Ko.DOCTYPE_SYSTEM_IDENTIFIER_SINGLE_QUOTED:
        this._stateDoctypeSystemIdentifierSingleQuoted(e9);
        break;
      case Ko.AFTER_DOCTYPE_SYSTEM_IDENTIFIER:
        this._stateAfterDoctypeSystemIdentifier(e9);
        break;
      case Ko.BOGUS_DOCTYPE:
        this._stateBogusDoctype(e9);
        break;
      case Ko.CDATA_SECTION:
        this._stateCdataSection(e9);
        break;
      case Ko.CDATA_SECTION_BRACKET:
        this._stateCdataSectionBracket(e9);
        break;
      case Ko.CDATA_SECTION_END:
        this._stateCdataSectionEnd(e9);
        break;
      case Ko.CHARACTER_REFERENCE:
        this._stateCharacterReference(e9);
        break;
      case Ko.NAMED_CHARACTER_REFERENCE:
        this._stateNamedCharacterReference(e9);
        break;
      case Ko.AMBIGUOUS_AMPERSAND:
        this._stateAmbiguousAmpersand(e9);
        break;
      case Ko.NUMERIC_CHARACTER_REFERENCE:
        this._stateNumericCharacterReference(e9);
        break;
      case Ko.HEXADEMICAL_CHARACTER_REFERENCE_START:
        this._stateHexademicalCharacterReferenceStart(e9);
        break;
      case Ko.HEXADEMICAL_CHARACTER_REFERENCE:
        this._stateHexademicalCharacterReference(e9);
        break;
      case Ko.DECIMAL_CHARACTER_REFERENCE:
        this._stateDecimalCharacterReference(e9);
        break;
      case Ko.NUMERIC_CHARACTER_REFERENCE_END:
        this._stateNumericCharacterReferenceEnd(e9);
        break;
      default:
        throw new Error("Unknown state");
    }
  }
  _stateData(e9) {
    switch (e9) {
      case io.LESS_THAN_SIGN:
        this.state = Ko.TAG_OPEN;
        break;
      case io.AMPERSAND:
        this.returnState = Ko.DATA, this.state = Ko.CHARACTER_REFERENCE;
        break;
      case io.NULL:
        this._err(Eo.unexpectedNullCharacter), this._emitCodePoint(e9);
        break;
      case io.EOF:
        this._emitEOFToken();
        break;
      default:
        this._emitCodePoint(e9);
    }
  }
  _stateRcdata(e9) {
    switch (e9) {
      case io.AMPERSAND:
        this.returnState = Ko.RCDATA, this.state = Ko.CHARACTER_REFERENCE;
        break;
      case io.LESS_THAN_SIGN:
        this.state = Ko.RCDATA_LESS_THAN_SIGN;
        break;
      case io.NULL:
        this._err(Eo.unexpectedNullCharacter), this._emitChars("\uFFFD");
        break;
      case io.EOF:
        this._emitEOFToken();
        break;
      default:
        this._emitCodePoint(e9);
    }
  }
  _stateRawtext(e9) {
    switch (e9) {
      case io.LESS_THAN_SIGN:
        this.state = Ko.RAWTEXT_LESS_THAN_SIGN;
        break;
      case io.NULL:
        this._err(Eo.unexpectedNullCharacter), this._emitChars("\uFFFD");
        break;
      case io.EOF:
        this._emitEOFToken();
        break;
      default:
        this._emitCodePoint(e9);
    }
  }
  _stateScriptData(e9) {
    switch (e9) {
      case io.LESS_THAN_SIGN:
        this.state = Ko.SCRIPT_DATA_LESS_THAN_SIGN;
        break;
      case io.NULL:
        this._err(Eo.unexpectedNullCharacter), this._emitChars("\uFFFD");
        break;
      case io.EOF:
        this._emitEOFToken();
        break;
      default:
        this._emitCodePoint(e9);
    }
  }
  _statePlaintext(e9) {
    switch (e9) {
      case io.NULL:
        this._err(Eo.unexpectedNullCharacter), this._emitChars("\uFFFD");
        break;
      case io.EOF:
        this._emitEOFToken();
        break;
      default:
        this._emitCodePoint(e9);
    }
  }
  _stateTagOpen(e9) {
    if (Qo(e9)) this._createStartTagToken(), this.state = Ko.TAG_NAME, this._stateTagName(e9);
    else switch (e9) {
      case io.EXCLAMATION_MARK:
        this.state = Ko.MARKUP_DECLARATION_OPEN;
        break;
      case io.SOLIDUS:
        this.state = Ko.END_TAG_OPEN;
        break;
      case io.QUESTION_MARK:
        this._err(Eo.unexpectedQuestionMarkInsteadOfTagName), this._createCommentToken(1), this.state = Ko.BOGUS_COMMENT, this._stateBogusComment(e9);
        break;
      case io.EOF:
        this._err(Eo.eofBeforeTagName), this._emitChars("<"), this._emitEOFToken();
        break;
      default:
        this._err(Eo.invalidFirstCharacterOfTagName), this._emitChars("<"), this.state = Ko.DATA, this._stateData(e9);
    }
  }
  _stateEndTagOpen(e9) {
    if (Qo(e9)) this._createEndTagToken(), this.state = Ko.TAG_NAME, this._stateTagName(e9);
    else switch (e9) {
      case io.GREATER_THAN_SIGN:
        this._err(Eo.missingEndTagName), this.state = Ko.DATA;
        break;
      case io.EOF:
        this._err(Eo.eofBeforeTagName), this._emitChars("</"), this._emitEOFToken();
        break;
      default:
        this._err(Eo.invalidFirstCharacterOfTagName), this._createCommentToken(2), this.state = Ko.BOGUS_COMMENT, this._stateBogusComment(e9);
    }
  }
  _stateTagName(e9) {
    const t3 = this.currentToken;
    switch (e9) {
      case io.SPACE:
      case io.LINE_FEED:
      case io.TABULATION:
      case io.FORM_FEED:
        this.state = Ko.BEFORE_ATTRIBUTE_NAME;
        break;
      case io.SOLIDUS:
        this.state = Ko.SELF_CLOSING_START_TAG;
        break;
      case io.GREATER_THAN_SIGN:
        this.state = Ko.DATA, this.emitCurrentTagToken();
        break;
      case io.NULL:
        this._err(Eo.unexpectedNullCharacter), t3.tagName += "\uFFFD";
        break;
      case io.EOF:
        this._err(Eo.eofInTag), this._emitEOFToken();
        break;
      default:
        t3.tagName += String.fromCodePoint(Wo(e9) ? Jo(e9) : e9);
    }
  }
  _stateRcdataLessThanSign(e9) {
    e9 === io.SOLIDUS ? this.state = Ko.RCDATA_END_TAG_OPEN : (this._emitChars("<"), this.state = Ko.RCDATA, this._stateRcdata(e9));
  }
  _stateRcdataEndTagOpen(e9) {
    Qo(e9) ? (this.state = Ko.RCDATA_END_TAG_NAME, this._stateRcdataEndTagName(e9)) : (this._emitChars("</"), this.state = Ko.RCDATA, this._stateRcdata(e9));
  }
  handleSpecialEndTag(e9) {
    if (!this.preprocessor.startsWith(this.lastStartTagName, false)) return !this._ensureHibernation();
    this._createEndTagToken();
    this.currentToken.tagName = this.lastStartTagName;
    switch (this.preprocessor.peek(this.lastStartTagName.length)) {
      case io.SPACE:
      case io.LINE_FEED:
      case io.TABULATION:
      case io.FORM_FEED:
        return this._advanceBy(this.lastStartTagName.length), this.state = Ko.BEFORE_ATTRIBUTE_NAME, false;
      case io.SOLIDUS:
        return this._advanceBy(this.lastStartTagName.length), this.state = Ko.SELF_CLOSING_START_TAG, false;
      case io.GREATER_THAN_SIGN:
        return this._advanceBy(this.lastStartTagName.length), this.emitCurrentTagToken(), this.state = Ko.DATA, false;
      default:
        return !this._ensureHibernation();
    }
  }
  _stateRcdataEndTagName(e9) {
    this.handleSpecialEndTag(e9) && (this._emitChars("</"), this.state = Ko.RCDATA, this._stateRcdata(e9));
  }
  _stateRawtextLessThanSign(e9) {
    e9 === io.SOLIDUS ? this.state = Ko.RAWTEXT_END_TAG_OPEN : (this._emitChars("<"), this.state = Ko.RAWTEXT, this._stateRawtext(e9));
  }
  _stateRawtextEndTagOpen(e9) {
    Qo(e9) ? (this.state = Ko.RAWTEXT_END_TAG_NAME, this._stateRawtextEndTagName(e9)) : (this._emitChars("</"), this.state = Ko.RAWTEXT, this._stateRawtext(e9));
  }
  _stateRawtextEndTagName(e9) {
    this.handleSpecialEndTag(e9) && (this._emitChars("</"), this.state = Ko.RAWTEXT, this._stateRawtext(e9));
  }
  _stateScriptDataLessThanSign(e9) {
    switch (e9) {
      case io.SOLIDUS:
        this.state = Ko.SCRIPT_DATA_END_TAG_OPEN;
        break;
      case io.EXCLAMATION_MARK:
        this.state = Ko.SCRIPT_DATA_ESCAPE_START, this._emitChars("<!");
        break;
      default:
        this._emitChars("<"), this.state = Ko.SCRIPT_DATA, this._stateScriptData(e9);
    }
  }
  _stateScriptDataEndTagOpen(e9) {
    Qo(e9) ? (this.state = Ko.SCRIPT_DATA_END_TAG_NAME, this._stateScriptDataEndTagName(e9)) : (this._emitChars("</"), this.state = Ko.SCRIPT_DATA, this._stateScriptData(e9));
  }
  _stateScriptDataEndTagName(e9) {
    this.handleSpecialEndTag(e9) && (this._emitChars("</"), this.state = Ko.SCRIPT_DATA, this._stateScriptData(e9));
  }
  _stateScriptDataEscapeStart(e9) {
    e9 === io.HYPHEN_MINUS ? (this.state = Ko.SCRIPT_DATA_ESCAPE_START_DASH, this._emitChars("-")) : (this.state = Ko.SCRIPT_DATA, this._stateScriptData(e9));
  }
  _stateScriptDataEscapeStartDash(e9) {
    e9 === io.HYPHEN_MINUS ? (this.state = Ko.SCRIPT_DATA_ESCAPED_DASH_DASH, this._emitChars("-")) : (this.state = Ko.SCRIPT_DATA, this._stateScriptData(e9));
  }
  _stateScriptDataEscaped(e9) {
    switch (e9) {
      case io.HYPHEN_MINUS:
        this.state = Ko.SCRIPT_DATA_ESCAPED_DASH, this._emitChars("-");
        break;
      case io.LESS_THAN_SIGN:
        this.state = Ko.SCRIPT_DATA_ESCAPED_LESS_THAN_SIGN;
        break;
      case io.NULL:
        this._err(Eo.unexpectedNullCharacter), this._emitChars("\uFFFD");
        break;
      case io.EOF:
        this._err(Eo.eofInScriptHtmlCommentLikeText), this._emitEOFToken();
        break;
      default:
        this._emitCodePoint(e9);
    }
  }
  _stateScriptDataEscapedDash(e9) {
    switch (e9) {
      case io.HYPHEN_MINUS:
        this.state = Ko.SCRIPT_DATA_ESCAPED_DASH_DASH, this._emitChars("-");
        break;
      case io.LESS_THAN_SIGN:
        this.state = Ko.SCRIPT_DATA_ESCAPED_LESS_THAN_SIGN;
        break;
      case io.NULL:
        this._err(Eo.unexpectedNullCharacter), this.state = Ko.SCRIPT_DATA_ESCAPED, this._emitChars("\uFFFD");
        break;
      case io.EOF:
        this._err(Eo.eofInScriptHtmlCommentLikeText), this._emitEOFToken();
        break;
      default:
        this.state = Ko.SCRIPT_DATA_ESCAPED, this._emitCodePoint(e9);
    }
  }
  _stateScriptDataEscapedDashDash(e9) {
    switch (e9) {
      case io.HYPHEN_MINUS:
        this._emitChars("-");
        break;
      case io.LESS_THAN_SIGN:
        this.state = Ko.SCRIPT_DATA_ESCAPED_LESS_THAN_SIGN;
        break;
      case io.GREATER_THAN_SIGN:
        this.state = Ko.SCRIPT_DATA, this._emitChars(">");
        break;
      case io.NULL:
        this._err(Eo.unexpectedNullCharacter), this.state = Ko.SCRIPT_DATA_ESCAPED, this._emitChars("\uFFFD");
        break;
      case io.EOF:
        this._err(Eo.eofInScriptHtmlCommentLikeText), this._emitEOFToken();
        break;
      default:
        this.state = Ko.SCRIPT_DATA_ESCAPED, this._emitCodePoint(e9);
    }
  }
  _stateScriptDataEscapedLessThanSign(e9) {
    e9 === io.SOLIDUS ? this.state = Ko.SCRIPT_DATA_ESCAPED_END_TAG_OPEN : Qo(e9) ? (this._emitChars("<"), this.state = Ko.SCRIPT_DATA_DOUBLE_ESCAPE_START, this._stateScriptDataDoubleEscapeStart(e9)) : (this._emitChars("<"), this.state = Ko.SCRIPT_DATA_ESCAPED, this._stateScriptDataEscaped(e9));
  }
  _stateScriptDataEscapedEndTagOpen(e9) {
    Qo(e9) ? (this.state = Ko.SCRIPT_DATA_ESCAPED_END_TAG_NAME, this._stateScriptDataEscapedEndTagName(e9)) : (this._emitChars("</"), this.state = Ko.SCRIPT_DATA_ESCAPED, this._stateScriptDataEscaped(e9));
  }
  _stateScriptDataEscapedEndTagName(e9) {
    this.handleSpecialEndTag(e9) && (this._emitChars("</"), this.state = Ko.SCRIPT_DATA_ESCAPED, this._stateScriptDataEscaped(e9));
  }
  _stateScriptDataDoubleEscapeStart(e9) {
    if (this.preprocessor.startsWith(co, false) && ec(this.preprocessor.peek(co.length))) {
      this._emitCodePoint(e9);
      for (let e10 = 0; e10 < co.length; e10++) this._emitCodePoint(this._consume());
      this.state = Ko.SCRIPT_DATA_DOUBLE_ESCAPED;
    } else this._ensureHibernation() || (this.state = Ko.SCRIPT_DATA_ESCAPED, this._stateScriptDataEscaped(e9));
  }
  _stateScriptDataDoubleEscaped(e9) {
    switch (e9) {
      case io.HYPHEN_MINUS:
        this.state = Ko.SCRIPT_DATA_DOUBLE_ESCAPED_DASH, this._emitChars("-");
        break;
      case io.LESS_THAN_SIGN:
        this.state = Ko.SCRIPT_DATA_DOUBLE_ESCAPED_LESS_THAN_SIGN, this._emitChars("<");
        break;
      case io.NULL:
        this._err(Eo.unexpectedNullCharacter), this._emitChars("\uFFFD");
        break;
      case io.EOF:
        this._err(Eo.eofInScriptHtmlCommentLikeText), this._emitEOFToken();
        break;
      default:
        this._emitCodePoint(e9);
    }
  }
  _stateScriptDataDoubleEscapedDash(e9) {
    switch (e9) {
      case io.HYPHEN_MINUS:
        this.state = Ko.SCRIPT_DATA_DOUBLE_ESCAPED_DASH_DASH, this._emitChars("-");
        break;
      case io.LESS_THAN_SIGN:
        this.state = Ko.SCRIPT_DATA_DOUBLE_ESCAPED_LESS_THAN_SIGN, this._emitChars("<");
        break;
      case io.NULL:
        this._err(Eo.unexpectedNullCharacter), this.state = Ko.SCRIPT_DATA_DOUBLE_ESCAPED, this._emitChars("\uFFFD");
        break;
      case io.EOF:
        this._err(Eo.eofInScriptHtmlCommentLikeText), this._emitEOFToken();
        break;
      default:
        this.state = Ko.SCRIPT_DATA_DOUBLE_ESCAPED, this._emitCodePoint(e9);
    }
  }
  _stateScriptDataDoubleEscapedDashDash(e9) {
    switch (e9) {
      case io.HYPHEN_MINUS:
        this._emitChars("-");
        break;
      case io.LESS_THAN_SIGN:
        this.state = Ko.SCRIPT_DATA_DOUBLE_ESCAPED_LESS_THAN_SIGN, this._emitChars("<");
        break;
      case io.GREATER_THAN_SIGN:
        this.state = Ko.SCRIPT_DATA, this._emitChars(">");
        break;
      case io.NULL:
        this._err(Eo.unexpectedNullCharacter), this.state = Ko.SCRIPT_DATA_DOUBLE_ESCAPED, this._emitChars("\uFFFD");
        break;
      case io.EOF:
        this._err(Eo.eofInScriptHtmlCommentLikeText), this._emitEOFToken();
        break;
      default:
        this.state = Ko.SCRIPT_DATA_DOUBLE_ESCAPED, this._emitCodePoint(e9);
    }
  }
  _stateScriptDataDoubleEscapedLessThanSign(e9) {
    e9 === io.SOLIDUS ? (this.state = Ko.SCRIPT_DATA_DOUBLE_ESCAPE_END, this._emitChars("/")) : (this.state = Ko.SCRIPT_DATA_DOUBLE_ESCAPED, this._stateScriptDataDoubleEscaped(e9));
  }
  _stateScriptDataDoubleEscapeEnd(e9) {
    if (this.preprocessor.startsWith(co, false) && ec(this.preprocessor.peek(co.length))) {
      this._emitCodePoint(e9);
      for (let e10 = 0; e10 < co.length; e10++) this._emitCodePoint(this._consume());
      this.state = Ko.SCRIPT_DATA_ESCAPED;
    } else this._ensureHibernation() || (this.state = Ko.SCRIPT_DATA_DOUBLE_ESCAPED, this._stateScriptDataDoubleEscaped(e9));
  }
  _stateBeforeAttributeName(e9) {
    switch (e9) {
      case io.SPACE:
      case io.LINE_FEED:
      case io.TABULATION:
      case io.FORM_FEED:
        break;
      case io.SOLIDUS:
      case io.GREATER_THAN_SIGN:
      case io.EOF:
        this.state = Ko.AFTER_ATTRIBUTE_NAME, this._stateAfterAttributeName(e9);
        break;
      case io.EQUALS_SIGN:
        this._err(Eo.unexpectedEqualsSignBeforeAttributeName), this._createAttr("="), this.state = Ko.ATTRIBUTE_NAME;
        break;
      default:
        this._createAttr(""), this.state = Ko.ATTRIBUTE_NAME, this._stateAttributeName(e9);
    }
  }
  _stateAttributeName(e9) {
    switch (e9) {
      case io.SPACE:
      case io.LINE_FEED:
      case io.TABULATION:
      case io.FORM_FEED:
      case io.SOLIDUS:
      case io.GREATER_THAN_SIGN:
      case io.EOF:
        this._leaveAttrName(), this.state = Ko.AFTER_ATTRIBUTE_NAME, this._stateAfterAttributeName(e9);
        break;
      case io.EQUALS_SIGN:
        this._leaveAttrName(), this.state = Ko.BEFORE_ATTRIBUTE_VALUE;
        break;
      case io.QUOTATION_MARK:
      case io.APOSTROPHE:
      case io.LESS_THAN_SIGN:
        this._err(Eo.unexpectedCharacterInAttributeName), this.currentAttr.name += String.fromCodePoint(e9);
        break;
      case io.NULL:
        this._err(Eo.unexpectedNullCharacter), this.currentAttr.name += "\uFFFD";
        break;
      default:
        this.currentAttr.name += String.fromCodePoint(Wo(e9) ? Jo(e9) : e9);
    }
  }
  _stateAfterAttributeName(e9) {
    switch (e9) {
      case io.SPACE:
      case io.LINE_FEED:
      case io.TABULATION:
      case io.FORM_FEED:
        break;
      case io.SOLIDUS:
        this.state = Ko.SELF_CLOSING_START_TAG;
        break;
      case io.EQUALS_SIGN:
        this.state = Ko.BEFORE_ATTRIBUTE_VALUE;
        break;
      case io.GREATER_THAN_SIGN:
        this.state = Ko.DATA, this.emitCurrentTagToken();
        break;
      case io.EOF:
        this._err(Eo.eofInTag), this._emitEOFToken();
        break;
      default:
        this._createAttr(""), this.state = Ko.ATTRIBUTE_NAME, this._stateAttributeName(e9);
    }
  }
  _stateBeforeAttributeValue(e9) {
    switch (e9) {
      case io.SPACE:
      case io.LINE_FEED:
      case io.TABULATION:
      case io.FORM_FEED:
        break;
      case io.QUOTATION_MARK:
        this.state = Ko.ATTRIBUTE_VALUE_DOUBLE_QUOTED;
        break;
      case io.APOSTROPHE:
        this.state = Ko.ATTRIBUTE_VALUE_SINGLE_QUOTED;
        break;
      case io.GREATER_THAN_SIGN:
        this._err(Eo.missingAttributeValue), this.state = Ko.DATA, this.emitCurrentTagToken();
        break;
      default:
        this.state = Ko.ATTRIBUTE_VALUE_UNQUOTED, this._stateAttributeValueUnquoted(e9);
    }
  }
  _stateAttributeValueDoubleQuoted(e9) {
    switch (e9) {
      case io.QUOTATION_MARK:
        this.state = Ko.AFTER_ATTRIBUTE_VALUE_QUOTED;
        break;
      case io.AMPERSAND:
        this.returnState = Ko.ATTRIBUTE_VALUE_DOUBLE_QUOTED, this.state = Ko.CHARACTER_REFERENCE;
        break;
      case io.NULL:
        this._err(Eo.unexpectedNullCharacter), this.currentAttr.value += "\uFFFD";
        break;
      case io.EOF:
        this._err(Eo.eofInTag), this._emitEOFToken();
        break;
      default:
        this.currentAttr.value += String.fromCodePoint(e9);
    }
  }
  _stateAttributeValueSingleQuoted(e9) {
    switch (e9) {
      case io.APOSTROPHE:
        this.state = Ko.AFTER_ATTRIBUTE_VALUE_QUOTED;
        break;
      case io.AMPERSAND:
        this.returnState = Ko.ATTRIBUTE_VALUE_SINGLE_QUOTED, this.state = Ko.CHARACTER_REFERENCE;
        break;
      case io.NULL:
        this._err(Eo.unexpectedNullCharacter), this.currentAttr.value += "\uFFFD";
        break;
      case io.EOF:
        this._err(Eo.eofInTag), this._emitEOFToken();
        break;
      default:
        this.currentAttr.value += String.fromCodePoint(e9);
    }
  }
  _stateAttributeValueUnquoted(e9) {
    switch (e9) {
      case io.SPACE:
      case io.LINE_FEED:
      case io.TABULATION:
      case io.FORM_FEED:
        this._leaveAttrValue(), this.state = Ko.BEFORE_ATTRIBUTE_NAME;
        break;
      case io.AMPERSAND:
        this.returnState = Ko.ATTRIBUTE_VALUE_UNQUOTED, this.state = Ko.CHARACTER_REFERENCE;
        break;
      case io.GREATER_THAN_SIGN:
        this._leaveAttrValue(), this.state = Ko.DATA, this.emitCurrentTagToken();
        break;
      case io.NULL:
        this._err(Eo.unexpectedNullCharacter), this.currentAttr.value += "\uFFFD";
        break;
      case io.QUOTATION_MARK:
      case io.APOSTROPHE:
      case io.LESS_THAN_SIGN:
      case io.EQUALS_SIGN:
      case io.GRAVE_ACCENT:
        this._err(Eo.unexpectedCharacterInUnquotedAttributeValue), this.currentAttr.value += String.fromCodePoint(e9);
        break;
      case io.EOF:
        this._err(Eo.eofInTag), this._emitEOFToken();
        break;
      default:
        this.currentAttr.value += String.fromCodePoint(e9);
    }
  }
  _stateAfterAttributeValueQuoted(e9) {
    switch (e9) {
      case io.SPACE:
      case io.LINE_FEED:
      case io.TABULATION:
      case io.FORM_FEED:
        this._leaveAttrValue(), this.state = Ko.BEFORE_ATTRIBUTE_NAME;
        break;
      case io.SOLIDUS:
        this._leaveAttrValue(), this.state = Ko.SELF_CLOSING_START_TAG;
        break;
      case io.GREATER_THAN_SIGN:
        this._leaveAttrValue(), this.state = Ko.DATA, this.emitCurrentTagToken();
        break;
      case io.EOF:
        this._err(Eo.eofInTag), this._emitEOFToken();
        break;
      default:
        this._err(Eo.missingWhitespaceBetweenAttributes), this.state = Ko.BEFORE_ATTRIBUTE_NAME, this._stateBeforeAttributeName(e9);
    }
  }
  _stateSelfClosingStartTag(e9) {
    switch (e9) {
      case io.GREATER_THAN_SIGN:
        this.currentToken.selfClosing = true, this.state = Ko.DATA, this.emitCurrentTagToken();
        break;
      case io.EOF:
        this._err(Eo.eofInTag), this._emitEOFToken();
        break;
      default:
        this._err(Eo.unexpectedSolidusInTag), this.state = Ko.BEFORE_ATTRIBUTE_NAME, this._stateBeforeAttributeName(e9);
    }
  }
  _stateBogusComment(e9) {
    const t3 = this.currentToken;
    switch (e9) {
      case io.GREATER_THAN_SIGN:
        this.state = Ko.DATA, this.emitCurrentComment(t3);
        break;
      case io.EOF:
        this.emitCurrentComment(t3), this._emitEOFToken();
        break;
      case io.NULL:
        this._err(Eo.unexpectedNullCharacter), t3.data += "\uFFFD";
        break;
      default:
        t3.data += String.fromCodePoint(e9);
    }
  }
  _stateMarkupDeclarationOpen(e9) {
    this._consumeSequenceIfMatch(so, true) ? (this._createCommentToken(so.length + 1), this.state = Ko.COMMENT_START) : this._consumeSequenceIfMatch(oo, false) ? (this.currentLocation = this.getCurrentLocation(oo.length + 1), this.state = Ko.DOCTYPE) : this._consumeSequenceIfMatch(ao, true) ? this.inForeignNode ? this.state = Ko.CDATA_SECTION : (this._err(Eo.cdataInHtmlContent), this._createCommentToken(ao.length + 1), this.currentToken.data = "[CDATA[", this.state = Ko.BOGUS_COMMENT) : this._ensureHibernation() || (this._err(Eo.incorrectlyOpenedComment), this._createCommentToken(2), this.state = Ko.BOGUS_COMMENT, this._stateBogusComment(e9));
  }
  _stateCommentStart(e9) {
    switch (e9) {
      case io.HYPHEN_MINUS:
        this.state = Ko.COMMENT_START_DASH;
        break;
      case io.GREATER_THAN_SIGN: {
        this._err(Eo.abruptClosingOfEmptyComment), this.state = Ko.DATA;
        const e10 = this.currentToken;
        this.emitCurrentComment(e10);
        break;
      }
      default:
        this.state = Ko.COMMENT, this._stateComment(e9);
    }
  }
  _stateCommentStartDash(e9) {
    const t3 = this.currentToken;
    switch (e9) {
      case io.HYPHEN_MINUS:
        this.state = Ko.COMMENT_END;
        break;
      case io.GREATER_THAN_SIGN:
        this._err(Eo.abruptClosingOfEmptyComment), this.state = Ko.DATA, this.emitCurrentComment(t3);
        break;
      case io.EOF:
        this._err(Eo.eofInComment), this.emitCurrentComment(t3), this._emitEOFToken();
        break;
      default:
        t3.data += "-", this.state = Ko.COMMENT, this._stateComment(e9);
    }
  }
  _stateComment(e9) {
    const t3 = this.currentToken;
    switch (e9) {
      case io.HYPHEN_MINUS:
        this.state = Ko.COMMENT_END_DASH;
        break;
      case io.LESS_THAN_SIGN:
        t3.data += "<", this.state = Ko.COMMENT_LESS_THAN_SIGN;
        break;
      case io.NULL:
        this._err(Eo.unexpectedNullCharacter), t3.data += "\uFFFD";
        break;
      case io.EOF:
        this._err(Eo.eofInComment), this.emitCurrentComment(t3), this._emitEOFToken();
        break;
      default:
        t3.data += String.fromCodePoint(e9);
    }
  }
  _stateCommentLessThanSign(e9) {
    const t3 = this.currentToken;
    switch (e9) {
      case io.EXCLAMATION_MARK:
        t3.data += "!", this.state = Ko.COMMENT_LESS_THAN_SIGN_BANG;
        break;
      case io.LESS_THAN_SIGN:
        t3.data += "<";
        break;
      default:
        this.state = Ko.COMMENT, this._stateComment(e9);
    }
  }
  _stateCommentLessThanSignBang(e9) {
    e9 === io.HYPHEN_MINUS ? this.state = Ko.COMMENT_LESS_THAN_SIGN_BANG_DASH : (this.state = Ko.COMMENT, this._stateComment(e9));
  }
  _stateCommentLessThanSignBangDash(e9) {
    e9 === io.HYPHEN_MINUS ? this.state = Ko.COMMENT_LESS_THAN_SIGN_BANG_DASH_DASH : (this.state = Ko.COMMENT_END_DASH, this._stateCommentEndDash(e9));
  }
  _stateCommentLessThanSignBangDashDash(e9) {
    e9 !== io.GREATER_THAN_SIGN && e9 !== io.EOF && this._err(Eo.nestedComment), this.state = Ko.COMMENT_END, this._stateCommentEnd(e9);
  }
  _stateCommentEndDash(e9) {
    const t3 = this.currentToken;
    switch (e9) {
      case io.HYPHEN_MINUS:
        this.state = Ko.COMMENT_END;
        break;
      case io.EOF:
        this._err(Eo.eofInComment), this.emitCurrentComment(t3), this._emitEOFToken();
        break;
      default:
        t3.data += "-", this.state = Ko.COMMENT, this._stateComment(e9);
    }
  }
  _stateCommentEnd(e9) {
    const t3 = this.currentToken;
    switch (e9) {
      case io.GREATER_THAN_SIGN:
        this.state = Ko.DATA, this.emitCurrentComment(t3);
        break;
      case io.EXCLAMATION_MARK:
        this.state = Ko.COMMENT_END_BANG;
        break;
      case io.HYPHEN_MINUS:
        t3.data += "-";
        break;
      case io.EOF:
        this._err(Eo.eofInComment), this.emitCurrentComment(t3), this._emitEOFToken();
        break;
      default:
        t3.data += "--", this.state = Ko.COMMENT, this._stateComment(e9);
    }
  }
  _stateCommentEndBang(e9) {
    const t3 = this.currentToken;
    switch (e9) {
      case io.HYPHEN_MINUS:
        t3.data += "--!", this.state = Ko.COMMENT_END_DASH;
        break;
      case io.GREATER_THAN_SIGN:
        this._err(Eo.incorrectlyClosedComment), this.state = Ko.DATA, this.emitCurrentComment(t3);
        break;
      case io.EOF:
        this._err(Eo.eofInComment), this.emitCurrentComment(t3), this._emitEOFToken();
        break;
      default:
        t3.data += "--!", this.state = Ko.COMMENT, this._stateComment(e9);
    }
  }
  _stateDoctype(e9) {
    switch (e9) {
      case io.SPACE:
      case io.LINE_FEED:
      case io.TABULATION:
      case io.FORM_FEED:
        this.state = Ko.BEFORE_DOCTYPE_NAME;
        break;
      case io.GREATER_THAN_SIGN:
        this.state = Ko.BEFORE_DOCTYPE_NAME, this._stateBeforeDoctypeName(e9);
        break;
      case io.EOF: {
        this._err(Eo.eofInDoctype), this._createDoctypeToken(null);
        const e10 = this.currentToken;
        e10.forceQuirks = true, this.emitCurrentDoctype(e10), this._emitEOFToken();
        break;
      }
      default:
        this._err(Eo.missingWhitespaceBeforeDoctypeName), this.state = Ko.BEFORE_DOCTYPE_NAME, this._stateBeforeDoctypeName(e9);
    }
  }
  _stateBeforeDoctypeName(e9) {
    if (Wo(e9)) this._createDoctypeToken(String.fromCharCode(Jo(e9))), this.state = Ko.DOCTYPE_NAME;
    else switch (e9) {
      case io.SPACE:
      case io.LINE_FEED:
      case io.TABULATION:
      case io.FORM_FEED:
        break;
      case io.NULL:
        this._err(Eo.unexpectedNullCharacter), this._createDoctypeToken("\uFFFD"), this.state = Ko.DOCTYPE_NAME;
        break;
      case io.GREATER_THAN_SIGN: {
        this._err(Eo.missingDoctypeName), this._createDoctypeToken(null);
        const e10 = this.currentToken;
        e10.forceQuirks = true, this.emitCurrentDoctype(e10), this.state = Ko.DATA;
        break;
      }
      case io.EOF: {
        this._err(Eo.eofInDoctype), this._createDoctypeToken(null);
        const e10 = this.currentToken;
        e10.forceQuirks = true, this.emitCurrentDoctype(e10), this._emitEOFToken();
        break;
      }
      default:
        this._createDoctypeToken(String.fromCodePoint(e9)), this.state = Ko.DOCTYPE_NAME;
    }
  }
  _stateDoctypeName(e9) {
    const t3 = this.currentToken;
    switch (e9) {
      case io.SPACE:
      case io.LINE_FEED:
      case io.TABULATION:
      case io.FORM_FEED:
        this.state = Ko.AFTER_DOCTYPE_NAME;
        break;
      case io.GREATER_THAN_SIGN:
        this.state = Ko.DATA, this.emitCurrentDoctype(t3);
        break;
      case io.NULL:
        this._err(Eo.unexpectedNullCharacter), t3.name += "\uFFFD";
        break;
      case io.EOF:
        this._err(Eo.eofInDoctype), t3.forceQuirks = true, this.emitCurrentDoctype(t3), this._emitEOFToken();
        break;
      default:
        t3.name += String.fromCodePoint(Wo(e9) ? Jo(e9) : e9);
    }
  }
  _stateAfterDoctypeName(e9) {
    const t3 = this.currentToken;
    switch (e9) {
      case io.SPACE:
      case io.LINE_FEED:
      case io.TABULATION:
      case io.FORM_FEED:
        break;
      case io.GREATER_THAN_SIGN:
        this.state = Ko.DATA, this.emitCurrentDoctype(t3);
        break;
      case io.EOF:
        this._err(Eo.eofInDoctype), t3.forceQuirks = true, this.emitCurrentDoctype(t3), this._emitEOFToken();
        break;
      default:
        this._consumeSequenceIfMatch(lo, false) ? this.state = Ko.AFTER_DOCTYPE_PUBLIC_KEYWORD : this._consumeSequenceIfMatch(ho, false) ? this.state = Ko.AFTER_DOCTYPE_SYSTEM_KEYWORD : this._ensureHibernation() || (this._err(Eo.invalidCharacterSequenceAfterDoctypeName), t3.forceQuirks = true, this.state = Ko.BOGUS_DOCTYPE, this._stateBogusDoctype(e9));
    }
  }
  _stateAfterDoctypePublicKeyword(e9) {
    const t3 = this.currentToken;
    switch (e9) {
      case io.SPACE:
      case io.LINE_FEED:
      case io.TABULATION:
      case io.FORM_FEED:
        this.state = Ko.BEFORE_DOCTYPE_PUBLIC_IDENTIFIER;
        break;
      case io.QUOTATION_MARK:
        this._err(Eo.missingWhitespaceAfterDoctypePublicKeyword), t3.publicId = "", this.state = Ko.DOCTYPE_PUBLIC_IDENTIFIER_DOUBLE_QUOTED;
        break;
      case io.APOSTROPHE:
        this._err(Eo.missingWhitespaceAfterDoctypePublicKeyword), t3.publicId = "", this.state = Ko.DOCTYPE_PUBLIC_IDENTIFIER_SINGLE_QUOTED;
        break;
      case io.GREATER_THAN_SIGN:
        this._err(Eo.missingDoctypePublicIdentifier), t3.forceQuirks = true, this.state = Ko.DATA, this.emitCurrentDoctype(t3);
        break;
      case io.EOF:
        this._err(Eo.eofInDoctype), t3.forceQuirks = true, this.emitCurrentDoctype(t3), this._emitEOFToken();
        break;
      default:
        this._err(Eo.missingQuoteBeforeDoctypePublicIdentifier), t3.forceQuirks = true, this.state = Ko.BOGUS_DOCTYPE, this._stateBogusDoctype(e9);
    }
  }
  _stateBeforeDoctypePublicIdentifier(e9) {
    const t3 = this.currentToken;
    switch (e9) {
      case io.SPACE:
      case io.LINE_FEED:
      case io.TABULATION:
      case io.FORM_FEED:
        break;
      case io.QUOTATION_MARK:
        t3.publicId = "", this.state = Ko.DOCTYPE_PUBLIC_IDENTIFIER_DOUBLE_QUOTED;
        break;
      case io.APOSTROPHE:
        t3.publicId = "", this.state = Ko.DOCTYPE_PUBLIC_IDENTIFIER_SINGLE_QUOTED;
        break;
      case io.GREATER_THAN_SIGN:
        this._err(Eo.missingDoctypePublicIdentifier), t3.forceQuirks = true, this.state = Ko.DATA, this.emitCurrentDoctype(t3);
        break;
      case io.EOF:
        this._err(Eo.eofInDoctype), t3.forceQuirks = true, this.emitCurrentDoctype(t3), this._emitEOFToken();
        break;
      default:
        this._err(Eo.missingQuoteBeforeDoctypePublicIdentifier), t3.forceQuirks = true, this.state = Ko.BOGUS_DOCTYPE, this._stateBogusDoctype(e9);
    }
  }
  _stateDoctypePublicIdentifierDoubleQuoted(e9) {
    const t3 = this.currentToken;
    switch (e9) {
      case io.QUOTATION_MARK:
        this.state = Ko.AFTER_DOCTYPE_PUBLIC_IDENTIFIER;
        break;
      case io.NULL:
        this._err(Eo.unexpectedNullCharacter), t3.publicId += "\uFFFD";
        break;
      case io.GREATER_THAN_SIGN:
        this._err(Eo.abruptDoctypePublicIdentifier), t3.forceQuirks = true, this.emitCurrentDoctype(t3), this.state = Ko.DATA;
        break;
      case io.EOF:
        this._err(Eo.eofInDoctype), t3.forceQuirks = true, this.emitCurrentDoctype(t3), this._emitEOFToken();
        break;
      default:
        t3.publicId += String.fromCodePoint(e9);
    }
  }
  _stateDoctypePublicIdentifierSingleQuoted(e9) {
    const t3 = this.currentToken;
    switch (e9) {
      case io.APOSTROPHE:
        this.state = Ko.AFTER_DOCTYPE_PUBLIC_IDENTIFIER;
        break;
      case io.NULL:
        this._err(Eo.unexpectedNullCharacter), t3.publicId += "\uFFFD";
        break;
      case io.GREATER_THAN_SIGN:
        this._err(Eo.abruptDoctypePublicIdentifier), t3.forceQuirks = true, this.emitCurrentDoctype(t3), this.state = Ko.DATA;
        break;
      case io.EOF:
        this._err(Eo.eofInDoctype), t3.forceQuirks = true, this.emitCurrentDoctype(t3), this._emitEOFToken();
        break;
      default:
        t3.publicId += String.fromCodePoint(e9);
    }
  }
  _stateAfterDoctypePublicIdentifier(e9) {
    const t3 = this.currentToken;
    switch (e9) {
      case io.SPACE:
      case io.LINE_FEED:
      case io.TABULATION:
      case io.FORM_FEED:
        this.state = Ko.BETWEEN_DOCTYPE_PUBLIC_AND_SYSTEM_IDENTIFIERS;
        break;
      case io.GREATER_THAN_SIGN:
        this.state = Ko.DATA, this.emitCurrentDoctype(t3);
        break;
      case io.QUOTATION_MARK:
        this._err(Eo.missingWhitespaceBetweenDoctypePublicAndSystemIdentifiers), t3.systemId = "", this.state = Ko.DOCTYPE_SYSTEM_IDENTIFIER_DOUBLE_QUOTED;
        break;
      case io.APOSTROPHE:
        this._err(Eo.missingWhitespaceBetweenDoctypePublicAndSystemIdentifiers), t3.systemId = "", this.state = Ko.DOCTYPE_SYSTEM_IDENTIFIER_SINGLE_QUOTED;
        break;
      case io.EOF:
        this._err(Eo.eofInDoctype), t3.forceQuirks = true, this.emitCurrentDoctype(t3), this._emitEOFToken();
        break;
      default:
        this._err(Eo.missingQuoteBeforeDoctypeSystemIdentifier), t3.forceQuirks = true, this.state = Ko.BOGUS_DOCTYPE, this._stateBogusDoctype(e9);
    }
  }
  _stateBetweenDoctypePublicAndSystemIdentifiers(e9) {
    const t3 = this.currentToken;
    switch (e9) {
      case io.SPACE:
      case io.LINE_FEED:
      case io.TABULATION:
      case io.FORM_FEED:
        break;
      case io.GREATER_THAN_SIGN:
        this.emitCurrentDoctype(t3), this.state = Ko.DATA;
        break;
      case io.QUOTATION_MARK:
        t3.systemId = "", this.state = Ko.DOCTYPE_SYSTEM_IDENTIFIER_DOUBLE_QUOTED;
        break;
      case io.APOSTROPHE:
        t3.systemId = "", this.state = Ko.DOCTYPE_SYSTEM_IDENTIFIER_SINGLE_QUOTED;
        break;
      case io.EOF:
        this._err(Eo.eofInDoctype), t3.forceQuirks = true, this.emitCurrentDoctype(t3), this._emitEOFToken();
        break;
      default:
        this._err(Eo.missingQuoteBeforeDoctypeSystemIdentifier), t3.forceQuirks = true, this.state = Ko.BOGUS_DOCTYPE, this._stateBogusDoctype(e9);
    }
  }
  _stateAfterDoctypeSystemKeyword(e9) {
    const t3 = this.currentToken;
    switch (e9) {
      case io.SPACE:
      case io.LINE_FEED:
      case io.TABULATION:
      case io.FORM_FEED:
        this.state = Ko.BEFORE_DOCTYPE_SYSTEM_IDENTIFIER;
        break;
      case io.QUOTATION_MARK:
        this._err(Eo.missingWhitespaceAfterDoctypeSystemKeyword), t3.systemId = "", this.state = Ko.DOCTYPE_SYSTEM_IDENTIFIER_DOUBLE_QUOTED;
        break;
      case io.APOSTROPHE:
        this._err(Eo.missingWhitespaceAfterDoctypeSystemKeyword), t3.systemId = "", this.state = Ko.DOCTYPE_SYSTEM_IDENTIFIER_SINGLE_QUOTED;
        break;
      case io.GREATER_THAN_SIGN:
        this._err(Eo.missingDoctypeSystemIdentifier), t3.forceQuirks = true, this.state = Ko.DATA, this.emitCurrentDoctype(t3);
        break;
      case io.EOF:
        this._err(Eo.eofInDoctype), t3.forceQuirks = true, this.emitCurrentDoctype(t3), this._emitEOFToken();
        break;
      default:
        this._err(Eo.missingQuoteBeforeDoctypeSystemIdentifier), t3.forceQuirks = true, this.state = Ko.BOGUS_DOCTYPE, this._stateBogusDoctype(e9);
    }
  }
  _stateBeforeDoctypeSystemIdentifier(e9) {
    const t3 = this.currentToken;
    switch (e9) {
      case io.SPACE:
      case io.LINE_FEED:
      case io.TABULATION:
      case io.FORM_FEED:
        break;
      case io.QUOTATION_MARK:
        t3.systemId = "", this.state = Ko.DOCTYPE_SYSTEM_IDENTIFIER_DOUBLE_QUOTED;
        break;
      case io.APOSTROPHE:
        t3.systemId = "", this.state = Ko.DOCTYPE_SYSTEM_IDENTIFIER_SINGLE_QUOTED;
        break;
      case io.GREATER_THAN_SIGN:
        this._err(Eo.missingDoctypeSystemIdentifier), t3.forceQuirks = true, this.state = Ko.DATA, this.emitCurrentDoctype(t3);
        break;
      case io.EOF:
        this._err(Eo.eofInDoctype), t3.forceQuirks = true, this.emitCurrentDoctype(t3), this._emitEOFToken();
        break;
      default:
        this._err(Eo.missingQuoteBeforeDoctypeSystemIdentifier), t3.forceQuirks = true, this.state = Ko.BOGUS_DOCTYPE, this._stateBogusDoctype(e9);
    }
  }
  _stateDoctypeSystemIdentifierDoubleQuoted(e9) {
    const t3 = this.currentToken;
    switch (e9) {
      case io.QUOTATION_MARK:
        this.state = Ko.AFTER_DOCTYPE_SYSTEM_IDENTIFIER;
        break;
      case io.NULL:
        this._err(Eo.unexpectedNullCharacter), t3.systemId += "\uFFFD";
        break;
      case io.GREATER_THAN_SIGN:
        this._err(Eo.abruptDoctypeSystemIdentifier), t3.forceQuirks = true, this.emitCurrentDoctype(t3), this.state = Ko.DATA;
        break;
      case io.EOF:
        this._err(Eo.eofInDoctype), t3.forceQuirks = true, this.emitCurrentDoctype(t3), this._emitEOFToken();
        break;
      default:
        t3.systemId += String.fromCodePoint(e9);
    }
  }
  _stateDoctypeSystemIdentifierSingleQuoted(e9) {
    const t3 = this.currentToken;
    switch (e9) {
      case io.APOSTROPHE:
        this.state = Ko.AFTER_DOCTYPE_SYSTEM_IDENTIFIER;
        break;
      case io.NULL:
        this._err(Eo.unexpectedNullCharacter), t3.systemId += "\uFFFD";
        break;
      case io.GREATER_THAN_SIGN:
        this._err(Eo.abruptDoctypeSystemIdentifier), t3.forceQuirks = true, this.emitCurrentDoctype(t3), this.state = Ko.DATA;
        break;
      case io.EOF:
        this._err(Eo.eofInDoctype), t3.forceQuirks = true, this.emitCurrentDoctype(t3), this._emitEOFToken();
        break;
      default:
        t3.systemId += String.fromCodePoint(e9);
    }
  }
  _stateAfterDoctypeSystemIdentifier(e9) {
    const t3 = this.currentToken;
    switch (e9) {
      case io.SPACE:
      case io.LINE_FEED:
      case io.TABULATION:
      case io.FORM_FEED:
        break;
      case io.GREATER_THAN_SIGN:
        this.emitCurrentDoctype(t3), this.state = Ko.DATA;
        break;
      case io.EOF:
        this._err(Eo.eofInDoctype), t3.forceQuirks = true, this.emitCurrentDoctype(t3), this._emitEOFToken();
        break;
      default:
        this._err(Eo.unexpectedCharacterAfterDoctypeSystemIdentifier), this.state = Ko.BOGUS_DOCTYPE, this._stateBogusDoctype(e9);
    }
  }
  _stateBogusDoctype(e9) {
    const t3 = this.currentToken;
    switch (e9) {
      case io.GREATER_THAN_SIGN:
        this.emitCurrentDoctype(t3), this.state = Ko.DATA;
        break;
      case io.NULL:
        this._err(Eo.unexpectedNullCharacter);
        break;
      case io.EOF:
        this.emitCurrentDoctype(t3), this._emitEOFToken();
    }
  }
  _stateCdataSection(e9) {
    switch (e9) {
      case io.RIGHT_SQUARE_BRACKET:
        this.state = Ko.CDATA_SECTION_BRACKET;
        break;
      case io.EOF:
        this._err(Eo.eofInCdata), this._emitEOFToken();
        break;
      default:
        this._emitCodePoint(e9);
    }
  }
  _stateCdataSectionBracket(e9) {
    e9 === io.RIGHT_SQUARE_BRACKET ? this.state = Ko.CDATA_SECTION_END : (this._emitChars("]"), this.state = Ko.CDATA_SECTION, this._stateCdataSection(e9));
  }
  _stateCdataSectionEnd(e9) {
    switch (e9) {
      case io.GREATER_THAN_SIGN:
        this.state = Ko.DATA;
        break;
      case io.RIGHT_SQUARE_BRACKET:
        this._emitChars("]");
        break;
      default:
        this._emitChars("]]"), this.state = Ko.CDATA_SECTION, this._stateCdataSection(e9);
    }
  }
  _stateCharacterReference(e9) {
    e9 === io.NUMBER_SIGN ? this.state = Ko.NUMERIC_CHARACTER_REFERENCE : Xo(e9) ? (this.state = Ko.NAMED_CHARACTER_REFERENCE, this._stateNamedCharacterReference(e9)) : (this._flushCodePointConsumedAsCharacterReference(io.AMPERSAND), this._reconsumeInState(this.returnState, e9));
  }
  _stateNamedCharacterReference(e9) {
    const t3 = this._matchNamedCharacterReference(e9);
    if (this._ensureHibernation()) ;
    else if (t3) {
      for (let e10 = 0; e10 < t3.length; e10++) this._flushCodePointConsumedAsCharacterReference(t3[e10]);
      this.state = this.returnState;
    } else this._flushCodePointConsumedAsCharacterReference(io.AMPERSAND), this.state = Ko.AMBIGUOUS_AMPERSAND;
  }
  _stateAmbiguousAmpersand(e9) {
    Xo(e9) ? this._flushCodePointConsumedAsCharacterReference(e9) : (e9 === io.SEMICOLON && this._err(Eo.unknownNamedCharacterReference), this._reconsumeInState(this.returnState, e9));
  }
  _stateNumericCharacterReference(e9) {
    this.charRefCode = 0, e9 === io.LATIN_SMALL_X || e9 === io.LATIN_CAPITAL_X ? this.state = Ko.HEXADEMICAL_CHARACTER_REFERENCE_START : Vo(e9) ? (this.state = Ko.DECIMAL_CHARACTER_REFERENCE, this._stateDecimalCharacterReference(e9)) : (this._err(Eo.absenceOfDigitsInNumericCharacterReference), this._flushCodePointConsumedAsCharacterReference(io.AMPERSAND), this._flushCodePointConsumedAsCharacterReference(io.NUMBER_SIGN), this._reconsumeInState(this.returnState, e9));
  }
  _stateHexademicalCharacterReferenceStart(e9) {
    !(function(e10) {
      return Vo(e10) || $o(e10) || zo(e10);
    })(e9) ? (this._err(Eo.absenceOfDigitsInNumericCharacterReference), this._flushCodePointConsumedAsCharacterReference(io.AMPERSAND), this._flushCodePointConsumedAsCharacterReference(io.NUMBER_SIGN), this._unconsume(2), this.state = this.returnState) : (this.state = Ko.HEXADEMICAL_CHARACTER_REFERENCE, this._stateHexademicalCharacterReference(e9));
  }
  _stateHexademicalCharacterReference(e9) {
    $o(e9) ? this.charRefCode = 16 * this.charRefCode + e9 - 55 : zo(e9) ? this.charRefCode = 16 * this.charRefCode + e9 - 87 : Vo(e9) ? this.charRefCode = 16 * this.charRefCode + e9 - 48 : e9 === io.SEMICOLON ? this.state = Ko.NUMERIC_CHARACTER_REFERENCE_END : (this._err(Eo.missingSemicolonAfterCharacterReference), this.state = Ko.NUMERIC_CHARACTER_REFERENCE_END, this._stateNumericCharacterReferenceEnd(e9));
  }
  _stateDecimalCharacterReference(e9) {
    Vo(e9) ? this.charRefCode = 10 * this.charRefCode + e9 - 48 : e9 === io.SEMICOLON ? this.state = Ko.NUMERIC_CHARACTER_REFERENCE_END : (this._err(Eo.missingSemicolonAfterCharacterReference), this.state = Ko.NUMERIC_CHARACTER_REFERENCE_END, this._stateNumericCharacterReferenceEnd(e9));
  }
  _stateNumericCharacterReferenceEnd(e9) {
    if (this.charRefCode === io.NULL) this._err(Eo.nullCharacterReference), this.charRefCode = io.REPLACEMENT_CHARACTER;
    else if (this.charRefCode > 1114111) this._err(Eo.characterReferenceOutsideUnicodeRange), this.charRefCode = io.REPLACEMENT_CHARACTER;
    else if (uo(this.charRefCode)) this._err(Eo.surrogateCharacterReference), this.charRefCode = io.REPLACEMENT_CHARACTER;
    else if (fo(this.charRefCode)) this._err(Eo.noncharacterCharacterReference);
    else if (po(this.charRefCode) || this.charRefCode === io.CARRIAGE_RETURN) {
      this._err(Eo.controlCharacterReference);
      const e10 = qo.get(this.charRefCode);
      void 0 !== e10 && (this.charRefCode = e10);
    }
    this._flushCodePointConsumedAsCharacterReference(this.charRefCode), this._reconsumeInState(this.returnState, e9);
  }
};
var nc = /* @__PURE__ */ new Set([Po.DD, Po.DT, Po.LI, Po.OPTGROUP, Po.OPTION, Po.P, Po.RB, Po.RP, Po.RT, Po.RTC]);
var rc = /* @__PURE__ */ new Set([...nc, Po.CAPTION, Po.COLGROUP, Po.TBODY, Po.TD, Po.TFOOT, Po.TH, Po.THEAD, Po.TR]);
var ic = /* @__PURE__ */ new Map([[Po.APPLET, vo.HTML], [Po.CAPTION, vo.HTML], [Po.HTML, vo.HTML], [Po.MARQUEE, vo.HTML], [Po.OBJECT, vo.HTML], [Po.TABLE, vo.HTML], [Po.TD, vo.HTML], [Po.TEMPLATE, vo.HTML], [Po.TH, vo.HTML], [Po.ANNOTATION_XML, vo.MATHML], [Po.MI, vo.MATHML], [Po.MN, vo.MATHML], [Po.MO, vo.MATHML], [Po.MS, vo.MATHML], [Po.MTEXT, vo.MATHML], [Po.DESC, vo.SVG], [Po.FOREIGN_OBJECT, vo.SVG], [Po.TITLE, vo.SVG]]);
var sc = [Po.H1, Po.H2, Po.H3, Po.H4, Po.H5, Po.H6];
var ac = [Po.TR, Po.TEMPLATE, Po.HTML];
var oc = [Po.TBODY, Po.TFOOT, Po.THEAD, Po.TEMPLATE, Po.HTML];
var cc = [Po.TABLE, Po.TEMPLATE, Po.HTML];
var lc = [Po.TD, Po.TH];
var hc = class {
  constructor(e9, t3, n2) {
    this.treeAdapter = t3, this.handler = n2, this.items = [], this.tagIDs = [], this.stackTop = -1, this.tmplCount = 0, this.currentTagId = Po.UNKNOWN, this.current = e9;
  }
  get currentTmplContentOrNode() {
    return this._isInTemplate() ? this.treeAdapter.getTemplateContent(this.current) : this.current;
  }
  _indexOf(e9) {
    return this.items.lastIndexOf(e9, this.stackTop);
  }
  _isInTemplate() {
    return this.currentTagId === Po.TEMPLATE && this.treeAdapter.getNamespaceURI(this.current) === vo.HTML;
  }
  _updateCurrentElement() {
    this.current = this.items[this.stackTop], this.currentTagId = this.tagIDs[this.stackTop];
  }
  push(e9, t3) {
    this.stackTop++, this.items[this.stackTop] = e9, this.current = e9, this.tagIDs[this.stackTop] = t3, this.currentTagId = t3, this._isInTemplate() && this.tmplCount++, this.handler.onItemPush(e9, t3, true);
  }
  pop() {
    const e9 = this.current;
    this.tmplCount > 0 && this._isInTemplate() && this.tmplCount--, this.stackTop--, this._updateCurrentElement(), this.handler.onItemPop(e9, true);
  }
  replace(e9, t3) {
    const n2 = this._indexOf(e9);
    this.items[n2] = t3, n2 === this.stackTop && (this.current = t3);
  }
  insertAfter(e9, t3, n2) {
    const r2 = this._indexOf(e9) + 1;
    this.items.splice(r2, 0, t3), this.tagIDs.splice(r2, 0, n2), this.stackTop++, r2 === this.stackTop && this._updateCurrentElement(), this.handler.onItemPush(this.current, this.currentTagId, r2 === this.stackTop);
  }
  popUntilTagNamePopped(e9) {
    let t3 = this.stackTop + 1;
    do {
      t3 = this.tagIDs.lastIndexOf(e9, t3 - 1);
    } while (t3 > 0 && this.treeAdapter.getNamespaceURI(this.items[t3]) !== vo.HTML);
    this.shortenToLength(t3 < 0 ? 0 : t3);
  }
  shortenToLength(e9) {
    for (; this.stackTop >= e9; ) {
      const t3 = this.current;
      this.tmplCount > 0 && this._isInTemplate() && (this.tmplCount -= 1), this.stackTop--, this._updateCurrentElement(), this.handler.onItemPop(t3, this.stackTop < e9);
    }
  }
  popUntilElementPopped(e9) {
    const t3 = this._indexOf(e9);
    this.shortenToLength(t3 < 0 ? 0 : t3);
  }
  popUntilPopped(e9, t3) {
    const n2 = this._indexOfTagNames(e9, t3);
    this.shortenToLength(n2 < 0 ? 0 : n2);
  }
  popUntilNumberedHeaderPopped() {
    this.popUntilPopped(sc, vo.HTML);
  }
  popUntilTableCellPopped() {
    this.popUntilPopped(lc, vo.HTML);
  }
  popAllUpToHtmlElement() {
    this.tmplCount = 0, this.shortenToLength(1);
  }
  _indexOfTagNames(e9, t3) {
    for (let n2 = this.stackTop; n2 >= 0; n2--) if (e9.includes(this.tagIDs[n2]) && this.treeAdapter.getNamespaceURI(this.items[n2]) === t3) return n2;
    return -1;
  }
  clearBackTo(e9, t3) {
    const n2 = this._indexOfTagNames(e9, t3);
    this.shortenToLength(n2 + 1);
  }
  clearBackToTableContext() {
    this.clearBackTo(cc, vo.HTML);
  }
  clearBackToTableBodyContext() {
    this.clearBackTo(oc, vo.HTML);
  }
  clearBackToTableRowContext() {
    this.clearBackTo(ac, vo.HTML);
  }
  remove(e9) {
    const t3 = this._indexOf(e9);
    t3 >= 0 && (t3 === this.stackTop ? this.pop() : (this.items.splice(t3, 1), this.tagIDs.splice(t3, 1), this.stackTop--, this._updateCurrentElement(), this.handler.onItemPop(e9, false)));
  }
  tryPeekProperlyNestedBodyElement() {
    return this.stackTop >= 1 && this.tagIDs[1] === Po.BODY ? this.items[1] : null;
  }
  contains(e9) {
    return this._indexOf(e9) > -1;
  }
  getCommonAncestor(e9) {
    const t3 = this._indexOf(e9) - 1;
    return t3 >= 0 ? this.items[t3] : null;
  }
  isRootHtmlElementCurrent() {
    return 0 === this.stackTop && this.tagIDs[0] === Po.HTML;
  }
  hasInScope(e9) {
    for (let t3 = this.stackTop; t3 >= 0; t3--) {
      const n2 = this.tagIDs[t3], r2 = this.treeAdapter.getNamespaceURI(this.items[t3]);
      if (n2 === e9 && r2 === vo.HTML) return true;
      if (ic.get(n2) === r2) return false;
    }
    return true;
  }
  hasNumberedHeaderInScope() {
    for (let e9 = this.stackTop; e9 >= 0; e9--) {
      const t3 = this.tagIDs[e9], n2 = this.treeAdapter.getNamespaceURI(this.items[e9]);
      if (Go(t3) && n2 === vo.HTML) return true;
      if (ic.get(t3) === n2) return false;
    }
    return true;
  }
  hasInListItemScope(e9) {
    for (let t3 = this.stackTop; t3 >= 0; t3--) {
      const n2 = this.tagIDs[t3], r2 = this.treeAdapter.getNamespaceURI(this.items[t3]);
      if (n2 === e9 && r2 === vo.HTML) return true;
      if ((n2 === Po.UL || n2 === Po.OL) && r2 === vo.HTML || ic.get(n2) === r2) return false;
    }
    return true;
  }
  hasInButtonScope(e9) {
    for (let t3 = this.stackTop; t3 >= 0; t3--) {
      const n2 = this.tagIDs[t3], r2 = this.treeAdapter.getNamespaceURI(this.items[t3]);
      if (n2 === e9 && r2 === vo.HTML) return true;
      if (n2 === Po.BUTTON && r2 === vo.HTML || ic.get(n2) === r2) return false;
    }
    return true;
  }
  hasInTableScope(e9) {
    for (let t3 = this.stackTop; t3 >= 0; t3--) {
      const n2 = this.tagIDs[t3];
      if (this.treeAdapter.getNamespaceURI(this.items[t3]) === vo.HTML) {
        if (n2 === e9) return true;
        if (n2 === Po.TABLE || n2 === Po.TEMPLATE || n2 === Po.HTML) return false;
      }
    }
    return true;
  }
  hasTableBodyContextInTableScope() {
    for (let e9 = this.stackTop; e9 >= 0; e9--) {
      const t3 = this.tagIDs[e9];
      if (this.treeAdapter.getNamespaceURI(this.items[e9]) === vo.HTML) {
        if (t3 === Po.TBODY || t3 === Po.THEAD || t3 === Po.TFOOT) return true;
        if (t3 === Po.TABLE || t3 === Po.HTML) return false;
      }
    }
    return true;
  }
  hasInSelectScope(e9) {
    for (let t3 = this.stackTop; t3 >= 0; t3--) {
      const n2 = this.tagIDs[t3];
      if (this.treeAdapter.getNamespaceURI(this.items[t3]) === vo.HTML) {
        if (n2 === e9) return true;
        if (n2 !== Po.OPTION && n2 !== Po.OPTGROUP) return false;
      }
    }
    return true;
  }
  generateImpliedEndTags() {
    for (; nc.has(this.currentTagId); ) this.pop();
  }
  generateImpliedEndTagsThoroughly() {
    for (; rc.has(this.currentTagId); ) this.pop();
  }
  generateImpliedEndTagsWithExclusion(e9) {
    for (; this.currentTagId !== e9 && rc.has(this.currentTagId); ) this.pop();
  }
};
var uc;
!(function(e9) {
  e9[e9.Marker = 0] = "Marker", e9[e9.Element = 1] = "Element";
})(uc = uc || (uc = {}));
var pc = { type: uc.Marker };
var fc = class {
  constructor(e9) {
    this.treeAdapter = e9, this.entries = [], this.bookmark = null;
  }
  _getNoahArkConditionCandidates(e9, t3) {
    const n2 = [], r2 = t3.length, i2 = this.treeAdapter.getTagName(e9), s2 = this.treeAdapter.getNamespaceURI(e9);
    for (let e10 = 0; e10 < this.entries.length; e10++) {
      const t4 = this.entries[e10];
      if (t4.type === uc.Marker) break;
      const { element: a2 } = t4;
      if (this.treeAdapter.getTagName(a2) === i2 && this.treeAdapter.getNamespaceURI(a2) === s2) {
        const t5 = this.treeAdapter.getAttrList(a2);
        t5.length === r2 && n2.push({ idx: e10, attrs: t5 });
      }
    }
    return n2;
  }
  _ensureNoahArkCondition(e9) {
    if (this.entries.length < 3) return;
    const t3 = this.treeAdapter.getAttrList(e9), n2 = this._getNoahArkConditionCandidates(e9, t3);
    if (n2.length < 3) return;
    const r2 = new Map(t3.map(((e10) => [e10.name, e10.value])));
    let i2 = 0;
    for (let e10 = 0; e10 < n2.length; e10++) {
      const t4 = n2[e10];
      t4.attrs.every(((e11) => r2.get(e11.name) === e11.value)) && (i2 += 1, i2 >= 3 && this.entries.splice(t4.idx, 1));
    }
  }
  insertMarker() {
    this.entries.unshift(pc);
  }
  pushElement(e9, t3) {
    this._ensureNoahArkCondition(e9), this.entries.unshift({ type: uc.Element, element: e9, token: t3 });
  }
  insertElementAfterBookmark(e9, t3) {
    const n2 = this.entries.indexOf(this.bookmark);
    this.entries.splice(n2, 0, { type: uc.Element, element: e9, token: t3 });
  }
  removeEntry(e9) {
    const t3 = this.entries.indexOf(e9);
    t3 >= 0 && this.entries.splice(t3, 1);
  }
  clearToLastMarker() {
    const e9 = this.entries.indexOf(pc);
    e9 >= 0 ? this.entries.splice(0, e9 + 1) : this.entries.length = 0;
  }
  getElementEntryInScopeWithTagName(e9) {
    const t3 = this.entries.find(((t4) => t4.type === uc.Marker || this.treeAdapter.getTagName(t4.element) === e9));
    return t3 && t3.type === uc.Element ? t3 : null;
  }
  getElementEntry(e9) {
    return this.entries.find(((t3) => t3.type === uc.Element && t3.element === e9));
  }
};
function dc(e9) {
  return { nodeName: "#text", value: e9, parentNode: null };
}
var Ec = { createDocument: () => ({ nodeName: "#document", mode: Ro.NO_QUIRKS, childNodes: [] }), createDocumentFragment: () => ({ nodeName: "#document-fragment", childNodes: [] }), createElement: (e9, t3, n2) => ({ nodeName: e9, tagName: e9, attrs: n2, namespaceURI: t3, childNodes: [], parentNode: null }), createCommentNode: (e9) => ({ nodeName: "#comment", data: e9, parentNode: null }), appendChild(e9, t3) {
  e9.childNodes.push(t3), t3.parentNode = e9;
}, insertBefore(e9, t3, n2) {
  const r2 = e9.childNodes.indexOf(n2);
  e9.childNodes.splice(r2, 0, t3), t3.parentNode = e9;
}, setTemplateContent(e9, t3) {
  e9.content = t3;
}, getTemplateContent: (e9) => e9.content, setDocumentType(e9, t3, n2, r2) {
  const i2 = e9.childNodes.find(((e10) => "#documentType" === e10.nodeName));
  if (i2) i2.name = t3, i2.publicId = n2, i2.systemId = r2;
  else {
    const i3 = { nodeName: "#documentType", name: t3, publicId: n2, systemId: r2, parentNode: null };
    Ec.appendChild(e9, i3);
  }
}, setDocumentMode(e9, t3) {
  e9.mode = t3;
}, getDocumentMode: (e9) => e9.mode, detachNode(e9) {
  if (e9.parentNode) {
    const t3 = e9.parentNode.childNodes.indexOf(e9);
    e9.parentNode.childNodes.splice(t3, 1), e9.parentNode = null;
  }
}, insertText(e9, t3) {
  if (e9.childNodes.length > 0) {
    const n2 = e9.childNodes[e9.childNodes.length - 1];
    if (Ec.isTextNode(n2)) return void (n2.value += t3);
  }
  Ec.appendChild(e9, dc(t3));
}, insertTextBefore(e9, t3, n2) {
  const r2 = e9.childNodes[e9.childNodes.indexOf(n2) - 1];
  r2 && Ec.isTextNode(r2) ? r2.value += t3 : Ec.insertBefore(e9, dc(t3), n2);
}, adoptAttributes(e9, t3) {
  const n2 = new Set(e9.attrs.map(((e10) => e10.name)));
  for (let r2 = 0; r2 < t3.length; r2++) n2.has(t3[r2].name) || e9.attrs.push(t3[r2]);
}, getFirstChild: (e9) => e9.childNodes[0], getChildNodes: (e9) => e9.childNodes, getParentNode: (e9) => e9.parentNode, getAttrList: (e9) => e9.attrs, getTagName: (e9) => e9.tagName, getNamespaceURI: (e9) => e9.namespaceURI, getTextNodeContent: (e9) => e9.value, getCommentNodeContent: (e9) => e9.data, getDocumentTypeNodeName: (e9) => e9.name, getDocumentTypeNodePublicId: (e9) => e9.publicId, getDocumentTypeNodeSystemId: (e9) => e9.systemId, isTextNode: (e9) => "#text" === e9.nodeName, isCommentNode: (e9) => "#comment" === e9.nodeName, isDocumentTypeNode: (e9) => "#documentType" === e9.nodeName, isElementNode: (e9) => Object.prototype.hasOwnProperty.call(e9, "tagName"), setNodeSourceCodeLocation(e9, t3) {
  e9.sourceCodeLocation = t3;
}, getNodeSourceCodeLocation: (e9) => e9.sourceCodeLocation, updateNodeSourceCodeLocation(e9, t3) {
  e9.sourceCodeLocation = { ...e9.sourceCodeLocation, ...t3 };
} };
var mc = ["+//silmaril//dtd html pro v0r11 19970101//", "-//as//dtd html 3.0 aswedit + extensions//", "-//advasoft ltd//dtd html 3.0 aswedit + extensions//", "-//ietf//dtd html 2.0 level 1//", "-//ietf//dtd html 2.0 level 2//", "-//ietf//dtd html 2.0 strict level 1//", "-//ietf//dtd html 2.0 strict level 2//", "-//ietf//dtd html 2.0 strict//", "-//ietf//dtd html 2.0//", "-//ietf//dtd html 2.1e//", "-//ietf//dtd html 3.0//", "-//ietf//dtd html 3.2 final//", "-//ietf//dtd html 3.2//", "-//ietf//dtd html 3//", "-//ietf//dtd html level 0//", "-//ietf//dtd html level 1//", "-//ietf//dtd html level 2//", "-//ietf//dtd html level 3//", "-//ietf//dtd html strict level 0//", "-//ietf//dtd html strict level 1//", "-//ietf//dtd html strict level 2//", "-//ietf//dtd html strict level 3//", "-//ietf//dtd html strict//", "-//ietf//dtd html//", "-//metrius//dtd metrius presentational//", "-//microsoft//dtd internet explorer 2.0 html strict//", "-//microsoft//dtd internet explorer 2.0 html//", "-//microsoft//dtd internet explorer 2.0 tables//", "-//microsoft//dtd internet explorer 3.0 html strict//", "-//microsoft//dtd internet explorer 3.0 html//", "-//microsoft//dtd internet explorer 3.0 tables//", "-//netscape comm. corp.//dtd html//", "-//netscape comm. corp.//dtd strict html//", "-//o'reilly and associates//dtd html 2.0//", "-//o'reilly and associates//dtd html extended 1.0//", "-//o'reilly and associates//dtd html extended relaxed 1.0//", "-//sq//dtd html 2.0 hotmetal + extensions//", "-//softquad software//dtd hotmetal pro 6.0::19990601::extensions to html 4.0//", "-//softquad//dtd hotmetal pro 4.0::19971010::extensions to html 4.0//", "-//spyglass//dtd html 2.0 extended//", "-//sun microsystems corp.//dtd hotjava html//", "-//sun microsystems corp.//dtd hotjava strict html//", "-//w3c//dtd html 3 1995-03-24//", "-//w3c//dtd html 3.2 draft//", "-//w3c//dtd html 3.2 final//", "-//w3c//dtd html 3.2//", "-//w3c//dtd html 3.2s draft//", "-//w3c//dtd html 4.0 frameset//", "-//w3c//dtd html 4.0 transitional//", "-//w3c//dtd html experimental 19960712//", "-//w3c//dtd html experimental 970421//", "-//w3c//dtd w3 html//", "-//w3o//dtd w3 html 3.0//", "-//webtechs//dtd mozilla html 2.0//", "-//webtechs//dtd mozilla html//"];
var Tc = [...mc, "-//w3c//dtd html 4.01 frameset//", "-//w3c//dtd html 4.01 transitional//"];
var _c = /* @__PURE__ */ new Set(["-//w3o//dtd w3 html strict 3.0//en//", "-/w3c/dtd html 4.0 transitional/en", "html"]);
var Ac = ["-//w3c//dtd xhtml 1.0 frameset//", "-//w3c//dtd xhtml 1.0 transitional//"];
var gc = [...Ac, "-//w3c//dtd html 4.01 frameset//", "-//w3c//dtd html 4.01 transitional//"];
function Nc(e9, t3) {
  return t3.some(((t4) => e9.startsWith(t4)));
}
var Cc = "text/html";
var Ic = "application/xhtml+xml";
var Sc = new Map(["attributeName", "attributeType", "baseFrequency", "baseProfile", "calcMode", "clipPathUnits", "diffuseConstant", "edgeMode", "filterUnits", "glyphRef", "gradientTransform", "gradientUnits", "kernelMatrix", "kernelUnitLength", "keyPoints", "keySplines", "keyTimes", "lengthAdjust", "limitingConeAngle", "markerHeight", "markerUnits", "markerWidth", "maskContentUnits", "maskUnits", "numOctaves", "pathLength", "patternContentUnits", "patternTransform", "patternUnits", "pointsAtX", "pointsAtY", "pointsAtZ", "preserveAlpha", "preserveAspectRatio", "primitiveUnits", "refX", "refY", "repeatCount", "repeatDur", "requiredExtensions", "requiredFeatures", "specularConstant", "specularExponent", "spreadMethod", "startOffset", "stdDeviation", "stitchTiles", "surfaceScale", "systemLanguage", "tableValues", "targetX", "targetY", "textLength", "viewBox", "viewTarget", "xChannelSelector", "yChannelSelector", "zoomAndPan"].map(((e9) => [e9.toLowerCase(), e9])));
var bc = /* @__PURE__ */ new Map([["xlink:actuate", { prefix: "xlink", name: "actuate", namespace: vo.XLINK }], ["xlink:arcrole", { prefix: "xlink", name: "arcrole", namespace: vo.XLINK }], ["xlink:href", { prefix: "xlink", name: "href", namespace: vo.XLINK }], ["xlink:role", { prefix: "xlink", name: "role", namespace: vo.XLINK }], ["xlink:show", { prefix: "xlink", name: "show", namespace: vo.XLINK }], ["xlink:title", { prefix: "xlink", name: "title", namespace: vo.XLINK }], ["xlink:type", { prefix: "xlink", name: "type", namespace: vo.XLINK }], ["xml:base", { prefix: "xml", name: "base", namespace: vo.XML }], ["xml:lang", { prefix: "xml", name: "lang", namespace: vo.XML }], ["xml:space", { prefix: "xml", name: "space", namespace: vo.XML }], ["xmlns", { prefix: "", name: "xmlns", namespace: vo.XMLNS }], ["xmlns:xlink", { prefix: "xmlns", name: "xlink", namespace: vo.XMLNS }]]);
var Oc = new Map(["altGlyph", "altGlyphDef", "altGlyphItem", "animateColor", "animateMotion", "animateTransform", "clipPath", "feBlend", "feColorMatrix", "feComponentTransfer", "feComposite", "feConvolveMatrix", "feDiffuseLighting", "feDisplacementMap", "feDistantLight", "feFlood", "feFuncA", "feFuncB", "feFuncG", "feFuncR", "feGaussianBlur", "feImage", "feMerge", "feMergeNode", "feMorphology", "feOffset", "fePointLight", "feSpecularLighting", "feSpotLight", "feTile", "feTurbulence", "foreignObject", "glyphRef", "linearGradient", "radialGradient", "textPath"].map(((e9) => [e9.toLowerCase(), e9])));
var yc = /* @__PURE__ */ new Set([Po.B, Po.BIG, Po.BLOCKQUOTE, Po.BODY, Po.BR, Po.CENTER, Po.CODE, Po.DD, Po.DIV, Po.DL, Po.DT, Po.EM, Po.EMBED, Po.H1, Po.H2, Po.H3, Po.H4, Po.H5, Po.H6, Po.HEAD, Po.HR, Po.I, Po.IMG, Po.LI, Po.LISTING, Po.MENU, Po.META, Po.NOBR, Po.OL, Po.P, Po.PRE, Po.RUBY, Po.S, Po.SMALL, Po.SPAN, Po.STRONG, Po.STRIKE, Po.SUB, Po.SUP, Po.TABLE, Po.TT, Po.U, Po.UL, Po.VAR]);
function Lc(e9) {
  for (let t3 = 0; t3 < e9.attrs.length; t3++) if ("definitionurl" === e9.attrs[t3].name) {
    e9.attrs[t3].name = "definitionURL";
    break;
  }
}
function kc(e9) {
  for (let t3 = 0; t3 < e9.attrs.length; t3++) {
    const n2 = Sc.get(e9.attrs[t3].name);
    null != n2 && (e9.attrs[t3].name = n2);
  }
}
function vc(e9) {
  for (let t3 = 0; t3 < e9.attrs.length; t3++) {
    const n2 = bc.get(e9.attrs[t3].name);
    n2 && (e9.attrs[t3].prefix = n2.prefix, e9.attrs[t3].name = n2.name, e9.attrs[t3].namespace = n2.namespace);
  }
}
function Dc(e9, t3, n2, r2) {
  return (!r2 || r2 === vo.HTML) && (function(e10, t4, n3) {
    if (t4 === vo.MATHML && e10 === Po.ANNOTATION_XML) {
      for (let e11 = 0; e11 < n3.length; e11++) if (n3[e11].name === Do.ENCODING) {
        const t5 = n3[e11].value.toLowerCase();
        return t5 === Cc || t5 === Ic;
      }
    }
    return t4 === vo.SVG && (e10 === Po.FOREIGN_OBJECT || e10 === Po.DESC || e10 === Po.TITLE);
  })(e9, t3, n2) || (!r2 || r2 === vo.MATHML) && (function(e10, t4) {
    return t4 === vo.MATHML && (e10 === Po.MI || e10 === Po.MO || e10 === Po.MN || e10 === Po.MS || e10 === Po.MTEXT);
  })(e9, t3);
}
var Rc;
!(function(e9) {
  e9[e9.INITIAL = 0] = "INITIAL", e9[e9.BEFORE_HTML = 1] = "BEFORE_HTML", e9[e9.BEFORE_HEAD = 2] = "BEFORE_HEAD", e9[e9.IN_HEAD = 3] = "IN_HEAD", e9[e9.IN_HEAD_NO_SCRIPT = 4] = "IN_HEAD_NO_SCRIPT", e9[e9.AFTER_HEAD = 5] = "AFTER_HEAD", e9[e9.IN_BODY = 6] = "IN_BODY", e9[e9.TEXT = 7] = "TEXT", e9[e9.IN_TABLE = 8] = "IN_TABLE", e9[e9.IN_TABLE_TEXT = 9] = "IN_TABLE_TEXT", e9[e9.IN_CAPTION = 10] = "IN_CAPTION", e9[e9.IN_COLUMN_GROUP = 11] = "IN_COLUMN_GROUP", e9[e9.IN_TABLE_BODY = 12] = "IN_TABLE_BODY", e9[e9.IN_ROW = 13] = "IN_ROW", e9[e9.IN_CELL = 14] = "IN_CELL", e9[e9.IN_SELECT = 15] = "IN_SELECT", e9[e9.IN_SELECT_IN_TABLE = 16] = "IN_SELECT_IN_TABLE", e9[e9.IN_TEMPLATE = 17] = "IN_TEMPLATE", e9[e9.AFTER_BODY = 18] = "AFTER_BODY", e9[e9.IN_FRAMESET = 19] = "IN_FRAMESET", e9[e9.AFTER_FRAMESET = 20] = "AFTER_FRAMESET", e9[e9.AFTER_AFTER_BODY = 21] = "AFTER_AFTER_BODY", e9[e9.AFTER_AFTER_FRAMESET = 22] = "AFTER_AFTER_FRAMESET";
})(Rc || (Rc = {}));
var Mc = { startLine: -1, startCol: -1, startOffset: -1, endLine: -1, endCol: -1, endOffset: -1 };
var Pc = /* @__PURE__ */ new Set([Po.TABLE, Po.TBODY, Po.TFOOT, Po.THEAD, Po.TR]);
var xc = { scriptingEnabled: true, sourceCodeLocationInfo: false, treeAdapter: Ec, onParseError: null };
var wc = class {
  constructor(e9, t3, n2 = null, r2 = null) {
    this.fragmentContext = n2, this.scriptHandler = r2, this.currentToken = null, this.stopped = false, this.insertionMode = Rc.INITIAL, this.originalInsertionMode = Rc.INITIAL, this.headElement = null, this.formElement = null, this.currentNotInHTML = false, this.tmplInsertionModeStack = [], this.pendingCharacterTokens = [], this.hasNonWhitespacePendingCharacterToken = false, this.framesetOk = true, this.skipNextNewLine = false, this.fosterParentingEnabled = false, this.options = { ...xc, ...e9 }, this.treeAdapter = this.options.treeAdapter, this.onParseError = this.options.onParseError, this.onParseError && (this.options.sourceCodeLocationInfo = true), this.document = null != t3 ? t3 : this.treeAdapter.createDocument(), this.tokenizer = new tc(this.options, this), this.activeFormattingElements = new fc(this.treeAdapter), this.fragmentContextID = n2 ? Fo(this.treeAdapter.getTagName(n2)) : Po.UNKNOWN, this._setContextModes(null != n2 ? n2 : this.document, this.fragmentContextID), this.openElements = new hc(this.document, this.treeAdapter, this);
  }
  static parse(e9, t3) {
    const n2 = new this(t3);
    return n2.tokenizer.write(e9, true), n2.document;
  }
  static getFragmentParser(e9, t3) {
    const n2 = { ...xc, ...t3 };
    null != e9 || (e9 = n2.treeAdapter.createElement(Mo.TEMPLATE, vo.HTML, []));
    const r2 = n2.treeAdapter.createElement("documentmock", vo.HTML, []), i2 = new this(n2, r2, e9);
    return i2.fragmentContextID === Po.TEMPLATE && i2.tmplInsertionModeStack.unshift(Rc.IN_TEMPLATE), i2._initTokenizerForFragmentParsing(), i2._insertFakeRootElement(), i2._resetInsertionMode(), i2._findFormInFragmentContext(), i2;
  }
  getFragment() {
    const e9 = this.treeAdapter.getFirstChild(this.document), t3 = this.treeAdapter.createDocumentFragment();
    return this._adoptNodes(e9, t3), t3;
  }
  _err(e9, t3, n2) {
    var r2;
    if (!this.onParseError) return;
    const i2 = null !== (r2 = e9.location) && void 0 !== r2 ? r2 : Mc, s2 = { code: t3, startLine: i2.startLine, startCol: i2.startCol, startOffset: i2.startOffset, endLine: n2 ? i2.startLine : i2.endLine, endCol: n2 ? i2.startCol : i2.endCol, endOffset: n2 ? i2.startOffset : i2.endOffset };
    this.onParseError(s2);
  }
  onItemPush(e9, t3, n2) {
    var r2, i2;
    null === (i2 = (r2 = this.treeAdapter).onItemPush) || void 0 === i2 || i2.call(r2, e9), n2 && this.openElements.stackTop > 0 && this._setContextModes(e9, t3);
  }
  onItemPop(e9, t3) {
    var n2, r2;
    if (this.options.sourceCodeLocationInfo && this._setEndLocation(e9, this.currentToken), null === (r2 = (n2 = this.treeAdapter).onItemPop) || void 0 === r2 || r2.call(n2, e9, this.openElements.current), t3) {
      let e10, t4;
      0 === this.openElements.stackTop && this.fragmentContext ? (e10 = this.fragmentContext, t4 = this.fragmentContextID) : { current: e10, currentTagId: t4 } = this.openElements, this._setContextModes(e10, t4);
    }
  }
  _setContextModes(e9, t3) {
    const n2 = e9 === this.document || this.treeAdapter.getNamespaceURI(e9) === vo.HTML;
    this.currentNotInHTML = !n2, this.tokenizer.inForeignNode = !n2 && !this._isIntegrationPoint(t3, e9);
  }
  _switchToTextParsing(e9, t3) {
    this._insertElement(e9, vo.HTML), this.tokenizer.state = t3, this.originalInsertionMode = this.insertionMode, this.insertionMode = Rc.TEXT;
  }
  switchToPlaintextParsing() {
    this.insertionMode = Rc.TEXT, this.originalInsertionMode = Rc.IN_BODY, this.tokenizer.state = jo.PLAINTEXT;
  }
  _getAdjustedCurrentElement() {
    return 0 === this.openElements.stackTop && this.fragmentContext ? this.fragmentContext : this.openElements.current;
  }
  _findFormInFragmentContext() {
    let e9 = this.fragmentContext;
    for (; e9; ) {
      if (this.treeAdapter.getTagName(e9) === Mo.FORM) {
        this.formElement = e9;
        break;
      }
      e9 = this.treeAdapter.getParentNode(e9);
    }
  }
  _initTokenizerForFragmentParsing() {
    if (this.fragmentContext && this.treeAdapter.getNamespaceURI(this.fragmentContext) === vo.HTML) switch (this.fragmentContextID) {
      case Po.TITLE:
      case Po.TEXTAREA:
        this.tokenizer.state = jo.RCDATA;
        break;
      case Po.STYLE:
      case Po.XMP:
      case Po.IFRAME:
      case Po.NOEMBED:
      case Po.NOFRAMES:
      case Po.NOSCRIPT:
        this.tokenizer.state = jo.RAWTEXT;
        break;
      case Po.SCRIPT:
        this.tokenizer.state = jo.SCRIPT_DATA;
        break;
      case Po.PLAINTEXT:
        this.tokenizer.state = jo.PLAINTEXT;
    }
  }
  _setDocumentType(e9) {
    const t3 = e9.name || "", n2 = e9.publicId || "", r2 = e9.systemId || "";
    if (this.treeAdapter.setDocumentType(this.document, t3, n2, r2), e9.location) {
      const t4 = this.treeAdapter.getChildNodes(this.document).find(((e10) => this.treeAdapter.isDocumentTypeNode(e10)));
      t4 && this.treeAdapter.setNodeSourceCodeLocation(t4, e9.location);
    }
  }
  _attachElementToTree(e9, t3) {
    if (this.options.sourceCodeLocationInfo) {
      const n2 = t3 && { ...t3, startTag: t3 };
      this.treeAdapter.setNodeSourceCodeLocation(e9, n2);
    }
    if (this._shouldFosterParentOnInsertion()) this._fosterParentElement(e9);
    else {
      const t4 = this.openElements.currentTmplContentOrNode;
      this.treeAdapter.appendChild(t4, e9);
    }
  }
  _appendElement(e9, t3) {
    const n2 = this.treeAdapter.createElement(e9.tagName, t3, e9.attrs);
    this._attachElementToTree(n2, e9.location);
  }
  _insertElement(e9, t3) {
    const n2 = this.treeAdapter.createElement(e9.tagName, t3, e9.attrs);
    this._attachElementToTree(n2, e9.location), this.openElements.push(n2, e9.tagID);
  }
  _insertFakeElement(e9, t3) {
    const n2 = this.treeAdapter.createElement(e9, vo.HTML, []);
    this._attachElementToTree(n2, null), this.openElements.push(n2, t3);
  }
  _insertTemplate(e9) {
    const t3 = this.treeAdapter.createElement(e9.tagName, vo.HTML, e9.attrs), n2 = this.treeAdapter.createDocumentFragment();
    this.treeAdapter.setTemplateContent(t3, n2), this._attachElementToTree(t3, e9.location), this.openElements.push(t3, e9.tagID), this.options.sourceCodeLocationInfo && this.treeAdapter.setNodeSourceCodeLocation(n2, null);
  }
  _insertFakeRootElement() {
    const e9 = this.treeAdapter.createElement(Mo.HTML, vo.HTML, []);
    this.options.sourceCodeLocationInfo && this.treeAdapter.setNodeSourceCodeLocation(e9, null), this.treeAdapter.appendChild(this.openElements.current, e9), this.openElements.push(e9, Po.HTML);
  }
  _appendCommentNode(e9, t3) {
    const n2 = this.treeAdapter.createCommentNode(e9.data);
    this.treeAdapter.appendChild(t3, n2), this.options.sourceCodeLocationInfo && this.treeAdapter.setNodeSourceCodeLocation(n2, e9.location);
  }
  _insertCharacters(e9) {
    let t3, n2;
    if (this._shouldFosterParentOnInsertion() ? ({ parent: t3, beforeElement: n2 } = this._findFosterParentingLocation(), n2 ? this.treeAdapter.insertTextBefore(t3, e9.chars, n2) : this.treeAdapter.insertText(t3, e9.chars)) : (t3 = this.openElements.currentTmplContentOrNode, this.treeAdapter.insertText(t3, e9.chars)), !e9.location) return;
    const r2 = this.treeAdapter.getChildNodes(t3), i2 = n2 ? r2.lastIndexOf(n2) : r2.length, s2 = r2[i2 - 1];
    if (this.treeAdapter.getNodeSourceCodeLocation(s2)) {
      const { endLine: t4, endCol: n3, endOffset: r3 } = e9.location;
      this.treeAdapter.updateNodeSourceCodeLocation(s2, { endLine: t4, endCol: n3, endOffset: r3 });
    } else this.options.sourceCodeLocationInfo && this.treeAdapter.setNodeSourceCodeLocation(s2, e9.location);
  }
  _adoptNodes(e9, t3) {
    for (let n2 = this.treeAdapter.getFirstChild(e9); n2; n2 = this.treeAdapter.getFirstChild(e9)) this.treeAdapter.detachNode(n2), this.treeAdapter.appendChild(t3, n2);
  }
  _setEndLocation(e9, t3) {
    if (this.treeAdapter.getNodeSourceCodeLocation(e9) && t3.location) {
      const n2 = t3.location, r2 = this.treeAdapter.getTagName(e9), i2 = t3.type === To.END_TAG && r2 === t3.tagName ? { endTag: { ...n2 }, endLine: n2.endLine, endCol: n2.endCol, endOffset: n2.endOffset } : { endLine: n2.startLine, endCol: n2.startCol, endOffset: n2.startOffset };
      this.treeAdapter.updateNodeSourceCodeLocation(e9, i2);
    }
  }
  shouldProcessStartTagTokenInForeignContent(e9) {
    if (!this.currentNotInHTML) return false;
    let t3, n2;
    return 0 === this.openElements.stackTop && this.fragmentContext ? (t3 = this.fragmentContext, n2 = this.fragmentContextID) : { current: t3, currentTagId: n2 } = this.openElements, (e9.tagID !== Po.SVG || this.treeAdapter.getTagName(t3) !== Mo.ANNOTATION_XML || this.treeAdapter.getNamespaceURI(t3) !== vo.MATHML) && (this.tokenizer.inForeignNode || (e9.tagID === Po.MGLYPH || e9.tagID === Po.MALIGNMARK) && !this._isIntegrationPoint(n2, t3, vo.HTML));
  }
  _processToken(e9) {
    switch (e9.type) {
      case To.CHARACTER:
        this.onCharacter(e9);
        break;
      case To.NULL_CHARACTER:
        this.onNullCharacter(e9);
        break;
      case To.COMMENT:
        this.onComment(e9);
        break;
      case To.DOCTYPE:
        this.onDoctype(e9);
        break;
      case To.START_TAG:
        this._processStartTag(e9);
        break;
      case To.END_TAG:
        this.onEndTag(e9);
        break;
      case To.EOF:
        this.onEof(e9);
        break;
      case To.WHITESPACE_CHARACTER:
        this.onWhitespaceCharacter(e9);
    }
  }
  _isIntegrationPoint(e9, t3, n2) {
    return Dc(e9, this.treeAdapter.getNamespaceURI(t3), this.treeAdapter.getAttrList(t3), n2);
  }
  _reconstructActiveFormattingElements() {
    const e9 = this.activeFormattingElements.entries.length;
    if (e9) {
      const t3 = this.activeFormattingElements.entries.findIndex(((e10) => e10.type === uc.Marker || this.openElements.contains(e10.element)));
      for (let n2 = t3 < 0 ? e9 - 1 : t3 - 1; n2 >= 0; n2--) {
        const e10 = this.activeFormattingElements.entries[n2];
        this._insertElement(e10.token, this.treeAdapter.getNamespaceURI(e10.element)), e10.element = this.openElements.current;
      }
    }
  }
  _closeTableCell() {
    this.openElements.generateImpliedEndTags(), this.openElements.popUntilTableCellPopped(), this.activeFormattingElements.clearToLastMarker(), this.insertionMode = Rc.IN_ROW;
  }
  _closePElement() {
    this.openElements.generateImpliedEndTagsWithExclusion(Po.P), this.openElements.popUntilTagNamePopped(Po.P);
  }
  _resetInsertionMode() {
    for (let e9 = this.openElements.stackTop; e9 >= 0; e9--) switch (0 === e9 && this.fragmentContext ? this.fragmentContextID : this.openElements.tagIDs[e9]) {
      case Po.TR:
        return void (this.insertionMode = Rc.IN_ROW);
      case Po.TBODY:
      case Po.THEAD:
      case Po.TFOOT:
        return void (this.insertionMode = Rc.IN_TABLE_BODY);
      case Po.CAPTION:
        return void (this.insertionMode = Rc.IN_CAPTION);
      case Po.COLGROUP:
        return void (this.insertionMode = Rc.IN_COLUMN_GROUP);
      case Po.TABLE:
        return void (this.insertionMode = Rc.IN_TABLE);
      case Po.BODY:
        return void (this.insertionMode = Rc.IN_BODY);
      case Po.FRAMESET:
        return void (this.insertionMode = Rc.IN_FRAMESET);
      case Po.SELECT:
        return void this._resetInsertionModeForSelect(e9);
      case Po.TEMPLATE:
        return void (this.insertionMode = this.tmplInsertionModeStack[0]);
      case Po.HTML:
        return void (this.insertionMode = this.headElement ? Rc.AFTER_HEAD : Rc.BEFORE_HEAD);
      case Po.TD:
      case Po.TH:
        if (e9 > 0) return void (this.insertionMode = Rc.IN_CELL);
        break;
      case Po.HEAD:
        if (e9 > 0) return void (this.insertionMode = Rc.IN_HEAD);
    }
    this.insertionMode = Rc.IN_BODY;
  }
  _resetInsertionModeForSelect(e9) {
    if (e9 > 0) for (let t3 = e9 - 1; t3 > 0; t3--) {
      const e10 = this.openElements.tagIDs[t3];
      if (e10 === Po.TEMPLATE) break;
      if (e10 === Po.TABLE) return void (this.insertionMode = Rc.IN_SELECT_IN_TABLE);
    }
    this.insertionMode = Rc.IN_SELECT;
  }
  _isElementCausesFosterParenting(e9) {
    return Pc.has(e9);
  }
  _shouldFosterParentOnInsertion() {
    return this.fosterParentingEnabled && this._isElementCausesFosterParenting(this.openElements.currentTagId);
  }
  _findFosterParentingLocation() {
    for (let e9 = this.openElements.stackTop; e9 >= 0; e9--) {
      const t3 = this.openElements.items[e9];
      switch (this.openElements.tagIDs[e9]) {
        case Po.TEMPLATE:
          if (this.treeAdapter.getNamespaceURI(t3) === vo.HTML) return { parent: this.treeAdapter.getTemplateContent(t3), beforeElement: null };
          break;
        case Po.TABLE: {
          const n2 = this.treeAdapter.getParentNode(t3);
          return n2 ? { parent: n2, beforeElement: t3 } : { parent: this.openElements.items[e9 - 1], beforeElement: null };
        }
      }
    }
    return { parent: this.openElements.items[0], beforeElement: null };
  }
  _fosterParentElement(e9) {
    const t3 = this._findFosterParentingLocation();
    t3.beforeElement ? this.treeAdapter.insertBefore(t3.parent, e9, t3.beforeElement) : this.treeAdapter.appendChild(t3.parent, e9);
  }
  _isSpecialElement(e9, t3) {
    const n2 = this.treeAdapter.getNamespaceURI(e9);
    return Ho[n2].has(t3);
  }
  onCharacter(e9) {
    if (this.skipNextNewLine = false, this.tokenizer.inForeignNode) !(function(e10, t3) {
      e10._insertCharacters(t3), e10.framesetOk = false;
    })(this, e9);
    else switch (this.insertionMode) {
      case Rc.INITIAL:
        Vc(this, e9);
        break;
      case Rc.BEFORE_HTML:
        Wc(this, e9);
        break;
      case Rc.BEFORE_HEAD:
        Qc(this, e9);
        break;
      case Rc.IN_HEAD:
        zc(this, e9);
        break;
      case Rc.IN_HEAD_NO_SCRIPT:
        Jc(this, e9);
        break;
      case Rc.AFTER_HEAD:
        Zc(this, e9);
        break;
      case Rc.IN_BODY:
      case Rc.IN_CAPTION:
      case Rc.IN_CELL:
      case Rc.IN_TEMPLATE:
        nl(this, e9);
        break;
      case Rc.TEXT:
      case Rc.IN_SELECT:
      case Rc.IN_SELECT_IN_TABLE:
        this._insertCharacters(e9);
        break;
      case Rc.IN_TABLE:
      case Rc.IN_TABLE_BODY:
      case Rc.IN_ROW:
        ul(this, e9);
        break;
      case Rc.IN_TABLE_TEXT:
        ml(this, e9);
        break;
      case Rc.IN_COLUMN_GROUP:
        gl(this, e9);
        break;
      case Rc.AFTER_BODY:
        kl(this, e9);
        break;
      case Rc.AFTER_AFTER_BODY:
        vl(this, e9);
    }
  }
  onNullCharacter(e9) {
    if (this.skipNextNewLine = false, this.tokenizer.inForeignNode) !(function(e10, t3) {
      t3.chars = "\uFFFD", e10._insertCharacters(t3);
    })(this, e9);
    else switch (this.insertionMode) {
      case Rc.INITIAL:
        Vc(this, e9);
        break;
      case Rc.BEFORE_HTML:
        Wc(this, e9);
        break;
      case Rc.BEFORE_HEAD:
        Qc(this, e9);
        break;
      case Rc.IN_HEAD:
        zc(this, e9);
        break;
      case Rc.IN_HEAD_NO_SCRIPT:
        Jc(this, e9);
        break;
      case Rc.AFTER_HEAD:
        Zc(this, e9);
        break;
      case Rc.TEXT:
        this._insertCharacters(e9);
        break;
      case Rc.IN_TABLE:
      case Rc.IN_TABLE_BODY:
      case Rc.IN_ROW:
        ul(this, e9);
        break;
      case Rc.IN_COLUMN_GROUP:
        gl(this, e9);
        break;
      case Rc.AFTER_BODY:
        kl(this, e9);
        break;
      case Rc.AFTER_AFTER_BODY:
        vl(this, e9);
    }
  }
  onComment(e9) {
    if (this.skipNextNewLine = false, this.currentNotInHTML) Kc(this, e9);
    else switch (this.insertionMode) {
      case Rc.INITIAL:
      case Rc.BEFORE_HTML:
      case Rc.BEFORE_HEAD:
      case Rc.IN_HEAD:
      case Rc.IN_HEAD_NO_SCRIPT:
      case Rc.AFTER_HEAD:
      case Rc.IN_BODY:
      case Rc.IN_TABLE:
      case Rc.IN_CAPTION:
      case Rc.IN_COLUMN_GROUP:
      case Rc.IN_TABLE_BODY:
      case Rc.IN_ROW:
      case Rc.IN_CELL:
      case Rc.IN_SELECT:
      case Rc.IN_SELECT_IN_TABLE:
      case Rc.IN_TEMPLATE:
      case Rc.IN_FRAMESET:
      case Rc.AFTER_FRAMESET:
        Kc(this, e9);
        break;
      case Rc.IN_TABLE_TEXT:
        Tl(this, e9);
        break;
      case Rc.AFTER_BODY:
        !(function(e10, t3) {
          e10._appendCommentNode(t3, e10.openElements.items[0]);
        })(this, e9);
        break;
      case Rc.AFTER_AFTER_BODY:
      case Rc.AFTER_AFTER_FRAMESET:
        !(function(e10, t3) {
          e10._appendCommentNode(t3, e10.document);
        })(this, e9);
    }
  }
  onDoctype(e9) {
    switch (this.skipNextNewLine = false, this.insertionMode) {
      case Rc.INITIAL:
        !(function(e10, t3) {
          e10._setDocumentType(t3);
          const n2 = t3.forceQuirks ? Ro.QUIRKS : (function(e11) {
            if ("html" !== e11.name) return Ro.QUIRKS;
            const { systemId: t4 } = e11;
            if (t4 && "http://www.ibm.com/data/dtd/v11/ibmxhtml1-transitional.dtd" === t4.toLowerCase()) return Ro.QUIRKS;
            let { publicId: n3 } = e11;
            if (null !== n3) {
              if (n3 = n3.toLowerCase(), _c.has(n3)) return Ro.QUIRKS;
              let e12 = null === t4 ? Tc : mc;
              if (Nc(n3, e12)) return Ro.QUIRKS;
              if (e12 = null === t4 ? Ac : gc, Nc(n3, e12)) return Ro.LIMITED_QUIRKS;
            }
            return Ro.NO_QUIRKS;
          })(t3);
          (function(e11) {
            return "html" === e11.name && null === e11.publicId && (null === e11.systemId || "about:legacy-compat" === e11.systemId);
          })(t3) || e10._err(t3, Eo.nonConformingDoctype);
          e10.treeAdapter.setDocumentMode(e10.document, n2), e10.insertionMode = Rc.BEFORE_HTML;
        })(this, e9);
        break;
      case Rc.BEFORE_HEAD:
      case Rc.IN_HEAD:
      case Rc.IN_HEAD_NO_SCRIPT:
      case Rc.AFTER_HEAD:
        this._err(e9, Eo.misplacedDoctype);
        break;
      case Rc.IN_TABLE_TEXT:
        Tl(this, e9);
    }
  }
  onStartTag(e9) {
    this.skipNextNewLine = false, this.currentToken = e9, this._processStartTag(e9), e9.selfClosing && !e9.ackSelfClosing && this._err(e9, Eo.nonVoidHtmlElementStartTagWithTrailingSolidus);
  }
  _processStartTag(e9) {
    this.shouldProcessStartTagTokenInForeignContent(e9) ? (function(e10, t3) {
      if ((function(e11) {
        const t4 = e11.tagID;
        return t4 === Po.FONT && e11.attrs.some((({ name: e12 }) => e12 === Do.COLOR || e12 === Do.SIZE || e12 === Do.FACE)) || yc.has(t4);
      })(t3)) Dl(e10), e10._startTagOutsideForeignContent(t3);
      else {
        const n2 = e10._getAdjustedCurrentElement(), r2 = e10.treeAdapter.getNamespaceURI(n2);
        r2 === vo.MATHML ? Lc(t3) : r2 === vo.SVG && (!(function(e11) {
          const t4 = Oc.get(e11.tagName);
          null != t4 && (e11.tagName = t4, e11.tagID = Fo(e11.tagName));
        })(t3), kc(t3)), vc(t3), t3.selfClosing ? e10._appendElement(t3, r2) : e10._insertElement(t3, r2), t3.ackSelfClosing = true;
      }
    })(this, e9) : this._startTagOutsideForeignContent(e9);
  }
  _startTagOutsideForeignContent(e9) {
    switch (this.insertionMode) {
      case Rc.INITIAL:
        Vc(this, e9);
        break;
      case Rc.BEFORE_HTML:
        !(function(e10, t3) {
          t3.tagID === Po.HTML ? (e10._insertElement(t3, vo.HTML), e10.insertionMode = Rc.BEFORE_HEAD) : Wc(e10, t3);
        })(this, e9);
        break;
      case Rc.BEFORE_HEAD:
        !(function(e10, t3) {
          switch (t3.tagID) {
            case Po.HTML:
              ol(e10, t3);
              break;
            case Po.HEAD:
              e10._insertElement(t3, vo.HTML), e10.headElement = e10.openElements.current, e10.insertionMode = Rc.IN_HEAD;
              break;
            default:
              Qc(e10, t3);
          }
        })(this, e9);
        break;
      case Rc.IN_HEAD:
        Xc(this, e9);
        break;
      case Rc.IN_HEAD_NO_SCRIPT:
        !(function(e10, t3) {
          switch (t3.tagID) {
            case Po.HTML:
              ol(e10, t3);
              break;
            case Po.BASEFONT:
            case Po.BGSOUND:
            case Po.HEAD:
            case Po.LINK:
            case Po.META:
            case Po.NOFRAMES:
            case Po.STYLE:
              Xc(e10, t3);
              break;
            case Po.NOSCRIPT:
              e10._err(t3, Eo.nestedNoscriptInHead);
              break;
            default:
              Jc(e10, t3);
          }
        })(this, e9);
        break;
      case Rc.AFTER_HEAD:
        !(function(e10, t3) {
          switch (t3.tagID) {
            case Po.HTML:
              ol(e10, t3);
              break;
            case Po.BODY:
              e10._insertElement(t3, vo.HTML), e10.framesetOk = false, e10.insertionMode = Rc.IN_BODY;
              break;
            case Po.FRAMESET:
              e10._insertElement(t3, vo.HTML), e10.insertionMode = Rc.IN_FRAMESET;
              break;
            case Po.BASE:
            case Po.BASEFONT:
            case Po.BGSOUND:
            case Po.LINK:
            case Po.META:
            case Po.NOFRAMES:
            case Po.SCRIPT:
            case Po.STYLE:
            case Po.TEMPLATE:
            case Po.TITLE:
              e10._err(t3, Eo.abandonedHeadElementChild), e10.openElements.push(e10.headElement, Po.HEAD), Xc(e10, t3), e10.openElements.remove(e10.headElement);
              break;
            case Po.HEAD:
              e10._err(t3, Eo.misplacedStartTagForHeadElement);
              break;
            default:
              Zc(e10, t3);
          }
        })(this, e9);
        break;
      case Rc.IN_BODY:
        ol(this, e9);
        break;
      case Rc.IN_TABLE:
        pl(this, e9);
        break;
      case Rc.IN_TABLE_TEXT:
        Tl(this, e9);
        break;
      case Rc.IN_CAPTION:
        !(function(e10, t3) {
          const n2 = t3.tagID;
          _l.has(n2) ? e10.openElements.hasInTableScope(Po.CAPTION) && (e10.openElements.generateImpliedEndTags(), e10.openElements.popUntilTagNamePopped(Po.CAPTION), e10.activeFormattingElements.clearToLastMarker(), e10.insertionMode = Rc.IN_TABLE, pl(e10, t3)) : ol(e10, t3);
        })(this, e9);
        break;
      case Rc.IN_COLUMN_GROUP:
        Al(this, e9);
        break;
      case Rc.IN_TABLE_BODY:
        Nl(this, e9);
        break;
      case Rc.IN_ROW:
        Il(this, e9);
        break;
      case Rc.IN_CELL:
        !(function(e10, t3) {
          const n2 = t3.tagID;
          _l.has(n2) ? (e10.openElements.hasInTableScope(Po.TD) || e10.openElements.hasInTableScope(Po.TH)) && (e10._closeTableCell(), Il(e10, t3)) : ol(e10, t3);
        })(this, e9);
        break;
      case Rc.IN_SELECT:
        bl(this, e9);
        break;
      case Rc.IN_SELECT_IN_TABLE:
        !(function(e10, t3) {
          const n2 = t3.tagID;
          n2 === Po.CAPTION || n2 === Po.TABLE || n2 === Po.TBODY || n2 === Po.TFOOT || n2 === Po.THEAD || n2 === Po.TR || n2 === Po.TD || n2 === Po.TH ? (e10.openElements.popUntilTagNamePopped(Po.SELECT), e10._resetInsertionMode(), e10._processStartTag(t3)) : bl(e10, t3);
        })(this, e9);
        break;
      case Rc.IN_TEMPLATE:
        !(function(e10, t3) {
          switch (t3.tagID) {
            case Po.BASE:
            case Po.BASEFONT:
            case Po.BGSOUND:
            case Po.LINK:
            case Po.META:
            case Po.NOFRAMES:
            case Po.SCRIPT:
            case Po.STYLE:
            case Po.TEMPLATE:
            case Po.TITLE:
              Xc(e10, t3);
              break;
            case Po.CAPTION:
            case Po.COLGROUP:
            case Po.TBODY:
            case Po.TFOOT:
            case Po.THEAD:
              e10.tmplInsertionModeStack[0] = Rc.IN_TABLE, e10.insertionMode = Rc.IN_TABLE, pl(e10, t3);
              break;
            case Po.COL:
              e10.tmplInsertionModeStack[0] = Rc.IN_COLUMN_GROUP, e10.insertionMode = Rc.IN_COLUMN_GROUP, Al(e10, t3);
              break;
            case Po.TR:
              e10.tmplInsertionModeStack[0] = Rc.IN_TABLE_BODY, e10.insertionMode = Rc.IN_TABLE_BODY, Nl(e10, t3);
              break;
            case Po.TD:
            case Po.TH:
              e10.tmplInsertionModeStack[0] = Rc.IN_ROW, e10.insertionMode = Rc.IN_ROW, Il(e10, t3);
              break;
            default:
              e10.tmplInsertionModeStack[0] = Rc.IN_BODY, e10.insertionMode = Rc.IN_BODY, ol(e10, t3);
          }
        })(this, e9);
        break;
      case Rc.AFTER_BODY:
        !(function(e10, t3) {
          t3.tagID === Po.HTML ? ol(e10, t3) : kl(e10, t3);
        })(this, e9);
        break;
      case Rc.IN_FRAMESET:
        !(function(e10, t3) {
          switch (t3.tagID) {
            case Po.HTML:
              ol(e10, t3);
              break;
            case Po.FRAMESET:
              e10._insertElement(t3, vo.HTML);
              break;
            case Po.FRAME:
              e10._appendElement(t3, vo.HTML), t3.ackSelfClosing = true;
              break;
            case Po.NOFRAMES:
              Xc(e10, t3);
          }
        })(this, e9);
        break;
      case Rc.AFTER_FRAMESET:
        !(function(e10, t3) {
          switch (t3.tagID) {
            case Po.HTML:
              ol(e10, t3);
              break;
            case Po.NOFRAMES:
              Xc(e10, t3);
          }
        })(this, e9);
        break;
      case Rc.AFTER_AFTER_BODY:
        !(function(e10, t3) {
          t3.tagID === Po.HTML ? ol(e10, t3) : vl(e10, t3);
        })(this, e9);
        break;
      case Rc.AFTER_AFTER_FRAMESET:
        !(function(e10, t3) {
          switch (t3.tagID) {
            case Po.HTML:
              ol(e10, t3);
              break;
            case Po.NOFRAMES:
              Xc(e10, t3);
          }
        })(this, e9);
    }
  }
  onEndTag(e9) {
    this.skipNextNewLine = false, this.currentToken = e9, this.currentNotInHTML ? (function(e10, t3) {
      if (t3.tagID === Po.P || t3.tagID === Po.BR) return Dl(e10), void e10._endTagOutsideForeignContent(t3);
      for (let n2 = e10.openElements.stackTop; n2 > 0; n2--) {
        const r2 = e10.openElements.items[n2];
        if (e10.treeAdapter.getNamespaceURI(r2) === vo.HTML) {
          e10._endTagOutsideForeignContent(t3);
          break;
        }
        const i2 = e10.treeAdapter.getTagName(r2);
        if (i2.toLowerCase() === t3.tagName) {
          t3.tagName = i2, e10.openElements.shortenToLength(n2);
          break;
        }
      }
    })(this, e9) : this._endTagOutsideForeignContent(e9);
  }
  _endTagOutsideForeignContent(e9) {
    switch (this.insertionMode) {
      case Rc.INITIAL:
        Vc(this, e9);
        break;
      case Rc.BEFORE_HTML:
        !(function(e10, t3) {
          const n2 = t3.tagID;
          n2 !== Po.HTML && n2 !== Po.HEAD && n2 !== Po.BODY && n2 !== Po.BR || Wc(e10, t3);
        })(this, e9);
        break;
      case Rc.BEFORE_HEAD:
        !(function(e10, t3) {
          const n2 = t3.tagID;
          n2 === Po.HEAD || n2 === Po.BODY || n2 === Po.HTML || n2 === Po.BR ? Qc(e10, t3) : e10._err(t3, Eo.endTagWithoutMatchingOpenElement);
        })(this, e9);
        break;
      case Rc.IN_HEAD:
        !(function(e10, t3) {
          switch (t3.tagID) {
            case Po.HEAD:
              e10.openElements.pop(), e10.insertionMode = Rc.AFTER_HEAD;
              break;
            case Po.BODY:
            case Po.BR:
            case Po.HTML:
              zc(e10, t3);
              break;
            case Po.TEMPLATE:
              $c(e10, t3);
              break;
            default:
              e10._err(t3, Eo.endTagWithoutMatchingOpenElement);
          }
        })(this, e9);
        break;
      case Rc.IN_HEAD_NO_SCRIPT:
        !(function(e10, t3) {
          switch (t3.tagID) {
            case Po.NOSCRIPT:
              e10.openElements.pop(), e10.insertionMode = Rc.IN_HEAD;
              break;
            case Po.BR:
              Jc(e10, t3);
              break;
            default:
              e10._err(t3, Eo.endTagWithoutMatchingOpenElement);
          }
        })(this, e9);
        break;
      case Rc.AFTER_HEAD:
        !(function(e10, t3) {
          switch (t3.tagID) {
            case Po.BODY:
            case Po.HTML:
            case Po.BR:
              Zc(e10, t3);
              break;
            case Po.TEMPLATE:
              $c(e10, t3);
              break;
            default:
              e10._err(t3, Eo.endTagWithoutMatchingOpenElement);
          }
        })(this, e9);
        break;
      case Rc.IN_BODY:
        ll(this, e9);
        break;
      case Rc.TEXT:
        !(function(e10, t3) {
          var n2;
          t3.tagID === Po.SCRIPT && (null === (n2 = e10.scriptHandler) || void 0 === n2 || n2.call(e10, e10.openElements.current));
          e10.openElements.pop(), e10.insertionMode = e10.originalInsertionMode;
        })(this, e9);
        break;
      case Rc.IN_TABLE:
        fl(this, e9);
        break;
      case Rc.IN_TABLE_TEXT:
        Tl(this, e9);
        break;
      case Rc.IN_CAPTION:
        !(function(e10, t3) {
          const n2 = t3.tagID;
          switch (n2) {
            case Po.CAPTION:
            case Po.TABLE:
              e10.openElements.hasInTableScope(Po.CAPTION) && (e10.openElements.generateImpliedEndTags(), e10.openElements.popUntilTagNamePopped(Po.CAPTION), e10.activeFormattingElements.clearToLastMarker(), e10.insertionMode = Rc.IN_TABLE, n2 === Po.TABLE && fl(e10, t3));
              break;
            case Po.BODY:
            case Po.COL:
            case Po.COLGROUP:
            case Po.HTML:
            case Po.TBODY:
            case Po.TD:
            case Po.TFOOT:
            case Po.TH:
            case Po.THEAD:
            case Po.TR:
              break;
            default:
              ll(e10, t3);
          }
        })(this, e9);
        break;
      case Rc.IN_COLUMN_GROUP:
        !(function(e10, t3) {
          switch (t3.tagID) {
            case Po.COLGROUP:
              e10.openElements.currentTagId === Po.COLGROUP && (e10.openElements.pop(), e10.insertionMode = Rc.IN_TABLE);
              break;
            case Po.TEMPLATE:
              $c(e10, t3);
              break;
            case Po.COL:
              break;
            default:
              gl(e10, t3);
          }
        })(this, e9);
        break;
      case Rc.IN_TABLE_BODY:
        Cl(this, e9);
        break;
      case Rc.IN_ROW:
        Sl(this, e9);
        break;
      case Rc.IN_CELL:
        !(function(e10, t3) {
          const n2 = t3.tagID;
          switch (n2) {
            case Po.TD:
            case Po.TH:
              e10.openElements.hasInTableScope(n2) && (e10.openElements.generateImpliedEndTags(), e10.openElements.popUntilTagNamePopped(n2), e10.activeFormattingElements.clearToLastMarker(), e10.insertionMode = Rc.IN_ROW);
              break;
            case Po.TABLE:
            case Po.TBODY:
            case Po.TFOOT:
            case Po.THEAD:
            case Po.TR:
              e10.openElements.hasInTableScope(n2) && (e10._closeTableCell(), Sl(e10, t3));
              break;
            case Po.BODY:
            case Po.CAPTION:
            case Po.COL:
            case Po.COLGROUP:
            case Po.HTML:
              break;
            default:
              ll(e10, t3);
          }
        })(this, e9);
        break;
      case Rc.IN_SELECT:
        Ol(this, e9);
        break;
      case Rc.IN_SELECT_IN_TABLE:
        !(function(e10, t3) {
          const n2 = t3.tagID;
          n2 === Po.CAPTION || n2 === Po.TABLE || n2 === Po.TBODY || n2 === Po.TFOOT || n2 === Po.THEAD || n2 === Po.TR || n2 === Po.TD || n2 === Po.TH ? e10.openElements.hasInTableScope(n2) && (e10.openElements.popUntilTagNamePopped(Po.SELECT), e10._resetInsertionMode(), e10.onEndTag(t3)) : Ol(e10, t3);
        })(this, e9);
        break;
      case Rc.IN_TEMPLATE:
        !(function(e10, t3) {
          t3.tagID === Po.TEMPLATE && $c(e10, t3);
        })(this, e9);
        break;
      case Rc.AFTER_BODY:
        Ll(this, e9);
        break;
      case Rc.IN_FRAMESET:
        !(function(e10, t3) {
          t3.tagID !== Po.FRAMESET || e10.openElements.isRootHtmlElementCurrent() || (e10.openElements.pop(), e10.fragmentContext || e10.openElements.currentTagId === Po.FRAMESET || (e10.insertionMode = Rc.AFTER_FRAMESET));
        })(this, e9);
        break;
      case Rc.AFTER_FRAMESET:
        !(function(e10, t3) {
          t3.tagID === Po.HTML && (e10.insertionMode = Rc.AFTER_AFTER_FRAMESET);
        })(this, e9);
        break;
      case Rc.AFTER_AFTER_BODY:
        vl(this, e9);
    }
  }
  onEof(e9) {
    switch (this.insertionMode) {
      case Rc.INITIAL:
        Vc(this, e9);
        break;
      case Rc.BEFORE_HTML:
        Wc(this, e9);
        break;
      case Rc.BEFORE_HEAD:
        Qc(this, e9);
        break;
      case Rc.IN_HEAD:
        zc(this, e9);
        break;
      case Rc.IN_HEAD_NO_SCRIPT:
        Jc(this, e9);
        break;
      case Rc.AFTER_HEAD:
        Zc(this, e9);
        break;
      case Rc.IN_BODY:
      case Rc.IN_TABLE:
      case Rc.IN_CAPTION:
      case Rc.IN_COLUMN_GROUP:
      case Rc.IN_TABLE_BODY:
      case Rc.IN_ROW:
      case Rc.IN_CELL:
      case Rc.IN_SELECT:
      case Rc.IN_SELECT_IN_TABLE:
        hl(this, e9);
        break;
      case Rc.TEXT:
        !(function(e10, t3) {
          e10._err(t3, Eo.eofInElementThatCanContainOnlyText), e10.openElements.pop(), e10.insertionMode = e10.originalInsertionMode, e10.onEof(t3);
        })(this, e9);
        break;
      case Rc.IN_TABLE_TEXT:
        Tl(this, e9);
        break;
      case Rc.IN_TEMPLATE:
        yl(this, e9);
        break;
      case Rc.AFTER_BODY:
      case Rc.IN_FRAMESET:
      case Rc.AFTER_FRAMESET:
      case Rc.AFTER_AFTER_BODY:
      case Rc.AFTER_AFTER_FRAMESET:
        jc(this, e9);
    }
  }
  onWhitespaceCharacter(e9) {
    if (this.skipNextNewLine && (this.skipNextNewLine = false, e9.chars.charCodeAt(0) === io.LINE_FEED)) {
      if (1 === e9.chars.length) return;
      e9.chars = e9.chars.substr(1);
    }
    if (this.tokenizer.inForeignNode) this._insertCharacters(e9);
    else switch (this.insertionMode) {
      case Rc.IN_HEAD:
      case Rc.IN_HEAD_NO_SCRIPT:
      case Rc.AFTER_HEAD:
      case Rc.TEXT:
      case Rc.IN_COLUMN_GROUP:
      case Rc.IN_SELECT:
      case Rc.IN_SELECT_IN_TABLE:
      case Rc.IN_FRAMESET:
      case Rc.AFTER_FRAMESET:
        this._insertCharacters(e9);
        break;
      case Rc.IN_BODY:
      case Rc.IN_CAPTION:
      case Rc.IN_CELL:
      case Rc.IN_TEMPLATE:
      case Rc.AFTER_BODY:
      case Rc.AFTER_AFTER_BODY:
      case Rc.AFTER_AFTER_FRAMESET:
        tl(this, e9);
        break;
      case Rc.IN_TABLE:
      case Rc.IN_TABLE_BODY:
      case Rc.IN_ROW:
        ul(this, e9);
        break;
      case Rc.IN_TABLE_TEXT:
        El(this, e9);
    }
  }
};
function Bc(e9, t3) {
  let n2 = e9.activeFormattingElements.getElementEntryInScopeWithTagName(t3.tagName);
  return n2 ? e9.openElements.contains(n2.element) ? e9.openElements.hasInScope(t3.tagID) || (n2 = null) : (e9.activeFormattingElements.removeEntry(n2), n2 = null) : cl(e9, t3), n2;
}
function Fc(e9, t3) {
  let n2 = null, r2 = e9.openElements.stackTop;
  for (; r2 >= 0; r2--) {
    const i2 = e9.openElements.items[r2];
    if (i2 === t3.element) break;
    e9._isSpecialElement(i2, e9.openElements.tagIDs[r2]) && (n2 = i2);
  }
  return n2 || (e9.openElements.shortenToLength(r2 < 0 ? 0 : r2), e9.activeFormattingElements.removeEntry(t3)), n2;
}
function Uc(e9, t3, n2) {
  let r2 = t3, i2 = e9.openElements.getCommonAncestor(t3);
  for (let s2 = 0, a2 = i2; a2 !== n2; s2++, a2 = i2) {
    i2 = e9.openElements.getCommonAncestor(a2);
    const n3 = e9.activeFormattingElements.getElementEntry(a2), o2 = n3 && s2 >= 3;
    !n3 || o2 ? (o2 && e9.activeFormattingElements.removeEntry(n3), e9.openElements.remove(a2)) : (a2 = Hc(e9, n3), r2 === t3 && (e9.activeFormattingElements.bookmark = n3), e9.treeAdapter.detachNode(r2), e9.treeAdapter.appendChild(a2, r2), r2 = a2);
  }
  return r2;
}
function Hc(e9, t3) {
  const n2 = e9.treeAdapter.getNamespaceURI(t3.element), r2 = e9.treeAdapter.createElement(t3.token.tagName, n2, t3.token.attrs);
  return e9.openElements.replace(t3.element, r2), t3.element = r2, r2;
}
function Gc(e9, t3, n2) {
  const r2 = Fo(e9.treeAdapter.getTagName(t3));
  if (e9._isElementCausesFosterParenting(r2)) e9._fosterParentElement(n2);
  else {
    const i2 = e9.treeAdapter.getNamespaceURI(t3);
    r2 === Po.TEMPLATE && i2 === vo.HTML && (t3 = e9.treeAdapter.getTemplateContent(t3)), e9.treeAdapter.appendChild(t3, n2);
  }
}
function Yc(e9, t3, n2) {
  const r2 = e9.treeAdapter.getNamespaceURI(n2.element), { token: i2 } = n2, s2 = e9.treeAdapter.createElement(i2.tagName, r2, i2.attrs);
  e9._adoptNodes(t3, s2), e9.treeAdapter.appendChild(t3, s2), e9.activeFormattingElements.insertElementAfterBookmark(s2, i2), e9.activeFormattingElements.removeEntry(n2), e9.openElements.remove(n2.element), e9.openElements.insertAfter(t3, s2, i2.tagID);
}
function qc(e9, t3) {
  for (let n2 = 0; n2 < 8; n2++) {
    const n3 = Bc(e9, t3);
    if (!n3) break;
    const r2 = Fc(e9, n3);
    if (!r2) break;
    e9.activeFormattingElements.bookmark = n3;
    const i2 = Uc(e9, r2, n3.element), s2 = e9.openElements.getCommonAncestor(n3.element);
    e9.treeAdapter.detachNode(i2), s2 && Gc(e9, s2, i2), Yc(e9, r2, n3);
  }
}
function Kc(e9, t3) {
  e9._appendCommentNode(t3, e9.openElements.currentTmplContentOrNode);
}
function jc(e9, t3) {
  if (e9.stopped = true, t3.location) {
    const n2 = e9.fragmentContext ? 0 : 2;
    for (let r2 = e9.openElements.stackTop; r2 >= n2; r2--) e9._setEndLocation(e9.openElements.items[r2], t3);
    if (!e9.fragmentContext && e9.openElements.stackTop >= 0) {
      const n3 = e9.openElements.items[0], r2 = e9.treeAdapter.getNodeSourceCodeLocation(n3);
      if (r2 && !r2.endTag && (e9._setEndLocation(n3, t3), e9.openElements.stackTop >= 1)) {
        const n4 = e9.openElements.items[1], r3 = e9.treeAdapter.getNodeSourceCodeLocation(n4);
        r3 && !r3.endTag && e9._setEndLocation(n4, t3);
      }
    }
  }
}
function Vc(e9, t3) {
  e9._err(t3, Eo.missingDoctype, true), e9.treeAdapter.setDocumentMode(e9.document, Ro.QUIRKS), e9.insertionMode = Rc.BEFORE_HTML, e9._processToken(t3);
}
function Wc(e9, t3) {
  e9._insertFakeRootElement(), e9.insertionMode = Rc.BEFORE_HEAD, e9._processToken(t3);
}
function Qc(e9, t3) {
  e9._insertFakeElement(Mo.HEAD, Po.HEAD), e9.headElement = e9.openElements.current, e9.insertionMode = Rc.IN_HEAD, e9._processToken(t3);
}
function Xc(e9, t3) {
  switch (t3.tagID) {
    case Po.HTML:
      ol(e9, t3);
      break;
    case Po.BASE:
    case Po.BASEFONT:
    case Po.BGSOUND:
    case Po.LINK:
    case Po.META:
      e9._appendElement(t3, vo.HTML), t3.ackSelfClosing = true;
      break;
    case Po.TITLE:
      e9._switchToTextParsing(t3, jo.RCDATA);
      break;
    case Po.NOSCRIPT:
      e9.options.scriptingEnabled ? e9._switchToTextParsing(t3, jo.RAWTEXT) : (e9._insertElement(t3, vo.HTML), e9.insertionMode = Rc.IN_HEAD_NO_SCRIPT);
      break;
    case Po.NOFRAMES:
    case Po.STYLE:
      e9._switchToTextParsing(t3, jo.RAWTEXT);
      break;
    case Po.SCRIPT:
      e9._switchToTextParsing(t3, jo.SCRIPT_DATA);
      break;
    case Po.TEMPLATE:
      e9._insertTemplate(t3), e9.activeFormattingElements.insertMarker(), e9.framesetOk = false, e9.insertionMode = Rc.IN_TEMPLATE, e9.tmplInsertionModeStack.unshift(Rc.IN_TEMPLATE);
      break;
    case Po.HEAD:
      e9._err(t3, Eo.misplacedStartTagForHeadElement);
      break;
    default:
      zc(e9, t3);
  }
}
function $c(e9, t3) {
  e9.openElements.tmplCount > 0 ? (e9.openElements.generateImpliedEndTagsThoroughly(), e9.openElements.currentTagId !== Po.TEMPLATE && e9._err(t3, Eo.closingOfElementWithOpenChildElements), e9.openElements.popUntilTagNamePopped(Po.TEMPLATE), e9.activeFormattingElements.clearToLastMarker(), e9.tmplInsertionModeStack.shift(), e9._resetInsertionMode()) : e9._err(t3, Eo.endTagWithoutMatchingOpenElement);
}
function zc(e9, t3) {
  e9.openElements.pop(), e9.insertionMode = Rc.AFTER_HEAD, e9._processToken(t3);
}
function Jc(e9, t3) {
  const n2 = t3.type === To.EOF ? Eo.openElementsLeftAfterEof : Eo.disallowedContentInNoscriptInHead;
  e9._err(t3, n2), e9.openElements.pop(), e9.insertionMode = Rc.IN_HEAD, e9._processToken(t3);
}
function Zc(e9, t3) {
  e9._insertFakeElement(Mo.BODY, Po.BODY), e9.insertionMode = Rc.IN_BODY, el(e9, t3);
}
function el(e9, t3) {
  switch (t3.type) {
    case To.CHARACTER:
      nl(e9, t3);
      break;
    case To.WHITESPACE_CHARACTER:
      tl(e9, t3);
      break;
    case To.COMMENT:
      Kc(e9, t3);
      break;
    case To.START_TAG:
      ol(e9, t3);
      break;
    case To.END_TAG:
      ll(e9, t3);
      break;
    case To.EOF:
      hl(e9, t3);
  }
}
function tl(e9, t3) {
  e9._reconstructActiveFormattingElements(), e9._insertCharacters(t3);
}
function nl(e9, t3) {
  e9._reconstructActiveFormattingElements(), e9._insertCharacters(t3), e9.framesetOk = false;
}
function rl(e9, t3) {
  e9._reconstructActiveFormattingElements(), e9._appendElement(t3, vo.HTML), e9.framesetOk = false, t3.ackSelfClosing = true;
}
function il(e9) {
  const t3 = _o(e9, Do.TYPE);
  return null != t3 && "hidden" === t3.toLowerCase();
}
function sl(e9, t3) {
  e9._switchToTextParsing(t3, jo.RAWTEXT);
}
function al(e9, t3) {
  e9._reconstructActiveFormattingElements(), e9._insertElement(t3, vo.HTML);
}
function ol(e9, t3) {
  switch (t3.tagID) {
    case Po.I:
    case Po.S:
    case Po.B:
    case Po.U:
    case Po.EM:
    case Po.TT:
    case Po.BIG:
    case Po.CODE:
    case Po.FONT:
    case Po.SMALL:
    case Po.STRIKE:
    case Po.STRONG:
      !(function(e10, t4) {
        e10._reconstructActiveFormattingElements(), e10._insertElement(t4, vo.HTML), e10.activeFormattingElements.pushElement(e10.openElements.current, t4);
      })(e9, t3);
      break;
    case Po.A:
      !(function(e10, t4) {
        const n2 = e10.activeFormattingElements.getElementEntryInScopeWithTagName(Mo.A);
        n2 && (qc(e10, t4), e10.openElements.remove(n2.element), e10.activeFormattingElements.removeEntry(n2)), e10._reconstructActiveFormattingElements(), e10._insertElement(t4, vo.HTML), e10.activeFormattingElements.pushElement(e10.openElements.current, t4);
      })(e9, t3);
      break;
    case Po.H1:
    case Po.H2:
    case Po.H3:
    case Po.H4:
    case Po.H5:
    case Po.H6:
      !(function(e10, t4) {
        e10.openElements.hasInButtonScope(Po.P) && e10._closePElement(), Go(e10.openElements.currentTagId) && e10.openElements.pop(), e10._insertElement(t4, vo.HTML);
      })(e9, t3);
      break;
    case Po.P:
    case Po.DL:
    case Po.OL:
    case Po.UL:
    case Po.DIV:
    case Po.DIR:
    case Po.NAV:
    case Po.MAIN:
    case Po.MENU:
    case Po.ASIDE:
    case Po.CENTER:
    case Po.FIGURE:
    case Po.FOOTER:
    case Po.HEADER:
    case Po.HGROUP:
    case Po.DIALOG:
    case Po.DETAILS:
    case Po.ADDRESS:
    case Po.ARTICLE:
    case Po.SECTION:
    case Po.SUMMARY:
    case Po.FIELDSET:
    case Po.BLOCKQUOTE:
    case Po.FIGCAPTION:
      !(function(e10, t4) {
        e10.openElements.hasInButtonScope(Po.P) && e10._closePElement(), e10._insertElement(t4, vo.HTML);
      })(e9, t3);
      break;
    case Po.LI:
    case Po.DD:
    case Po.DT:
      !(function(e10, t4) {
        e10.framesetOk = false;
        const n2 = t4.tagID;
        for (let t5 = e10.openElements.stackTop; t5 >= 0; t5--) {
          const r2 = e10.openElements.tagIDs[t5];
          if (n2 === Po.LI && r2 === Po.LI || (n2 === Po.DD || n2 === Po.DT) && (r2 === Po.DD || r2 === Po.DT)) {
            e10.openElements.generateImpliedEndTagsWithExclusion(r2), e10.openElements.popUntilTagNamePopped(r2);
            break;
          }
          if (r2 !== Po.ADDRESS && r2 !== Po.DIV && r2 !== Po.P && e10._isSpecialElement(e10.openElements.items[t5], r2)) break;
        }
        e10.openElements.hasInButtonScope(Po.P) && e10._closePElement(), e10._insertElement(t4, vo.HTML);
      })(e9, t3);
      break;
    case Po.BR:
    case Po.IMG:
    case Po.WBR:
    case Po.AREA:
    case Po.EMBED:
    case Po.KEYGEN:
      rl(e9, t3);
      break;
    case Po.HR:
      !(function(e10, t4) {
        e10.openElements.hasInButtonScope(Po.P) && e10._closePElement(), e10._appendElement(t4, vo.HTML), e10.framesetOk = false, t4.ackSelfClosing = true;
      })(e9, t3);
      break;
    case Po.RB:
    case Po.RTC:
      !(function(e10, t4) {
        e10.openElements.hasInScope(Po.RUBY) && e10.openElements.generateImpliedEndTags(), e10._insertElement(t4, vo.HTML);
      })(e9, t3);
      break;
    case Po.RT:
    case Po.RP:
      !(function(e10, t4) {
        e10.openElements.hasInScope(Po.RUBY) && e10.openElements.generateImpliedEndTagsWithExclusion(Po.RTC), e10._insertElement(t4, vo.HTML);
      })(e9, t3);
      break;
    case Po.PRE:
    case Po.LISTING:
      !(function(e10, t4) {
        e10.openElements.hasInButtonScope(Po.P) && e10._closePElement(), e10._insertElement(t4, vo.HTML), e10.skipNextNewLine = true, e10.framesetOk = false;
      })(e9, t3);
      break;
    case Po.XMP:
      !(function(e10, t4) {
        e10.openElements.hasInButtonScope(Po.P) && e10._closePElement(), e10._reconstructActiveFormattingElements(), e10.framesetOk = false, e10._switchToTextParsing(t4, jo.RAWTEXT);
      })(e9, t3);
      break;
    case Po.SVG:
      !(function(e10, t4) {
        e10._reconstructActiveFormattingElements(), kc(t4), vc(t4), t4.selfClosing ? e10._appendElement(t4, vo.SVG) : e10._insertElement(t4, vo.SVG), t4.ackSelfClosing = true;
      })(e9, t3);
      break;
    case Po.HTML:
      !(function(e10, t4) {
        0 === e10.openElements.tmplCount && e10.treeAdapter.adoptAttributes(e10.openElements.items[0], t4.attrs);
      })(e9, t3);
      break;
    case Po.BASE:
    case Po.LINK:
    case Po.META:
    case Po.STYLE:
    case Po.TITLE:
    case Po.SCRIPT:
    case Po.BGSOUND:
    case Po.BASEFONT:
    case Po.TEMPLATE:
      Xc(e9, t3);
      break;
    case Po.BODY:
      !(function(e10, t4) {
        const n2 = e10.openElements.tryPeekProperlyNestedBodyElement();
        n2 && 0 === e10.openElements.tmplCount && (e10.framesetOk = false, e10.treeAdapter.adoptAttributes(n2, t4.attrs));
      })(e9, t3);
      break;
    case Po.FORM:
      !(function(e10, t4) {
        const n2 = e10.openElements.tmplCount > 0;
        e10.formElement && !n2 || (e10.openElements.hasInButtonScope(Po.P) && e10._closePElement(), e10._insertElement(t4, vo.HTML), n2 || (e10.formElement = e10.openElements.current));
      })(e9, t3);
      break;
    case Po.NOBR:
      !(function(e10, t4) {
        e10._reconstructActiveFormattingElements(), e10.openElements.hasInScope(Po.NOBR) && (qc(e10, t4), e10._reconstructActiveFormattingElements()), e10._insertElement(t4, vo.HTML), e10.activeFormattingElements.pushElement(e10.openElements.current, t4);
      })(e9, t3);
      break;
    case Po.MATH:
      !(function(e10, t4) {
        e10._reconstructActiveFormattingElements(), Lc(t4), vc(t4), t4.selfClosing ? e10._appendElement(t4, vo.MATHML) : e10._insertElement(t4, vo.MATHML), t4.ackSelfClosing = true;
      })(e9, t3);
      break;
    case Po.TABLE:
      !(function(e10, t4) {
        e10.treeAdapter.getDocumentMode(e10.document) !== Ro.QUIRKS && e10.openElements.hasInButtonScope(Po.P) && e10._closePElement(), e10._insertElement(t4, vo.HTML), e10.framesetOk = false, e10.insertionMode = Rc.IN_TABLE;
      })(e9, t3);
      break;
    case Po.INPUT:
      !(function(e10, t4) {
        e10._reconstructActiveFormattingElements(), e10._appendElement(t4, vo.HTML), il(t4) || (e10.framesetOk = false), t4.ackSelfClosing = true;
      })(e9, t3);
      break;
    case Po.PARAM:
    case Po.TRACK:
    case Po.SOURCE:
      !(function(e10, t4) {
        e10._appendElement(t4, vo.HTML), t4.ackSelfClosing = true;
      })(e9, t3);
      break;
    case Po.IMAGE:
      !(function(e10, t4) {
        t4.tagName = Mo.IMG, t4.tagID = Po.IMG, rl(e10, t4);
      })(e9, t3);
      break;
    case Po.BUTTON:
      !(function(e10, t4) {
        e10.openElements.hasInScope(Po.BUTTON) && (e10.openElements.generateImpliedEndTags(), e10.openElements.popUntilTagNamePopped(Po.BUTTON)), e10._reconstructActiveFormattingElements(), e10._insertElement(t4, vo.HTML), e10.framesetOk = false;
      })(e9, t3);
      break;
    case Po.APPLET:
    case Po.OBJECT:
    case Po.MARQUEE:
      !(function(e10, t4) {
        e10._reconstructActiveFormattingElements(), e10._insertElement(t4, vo.HTML), e10.activeFormattingElements.insertMarker(), e10.framesetOk = false;
      })(e9, t3);
      break;
    case Po.IFRAME:
      !(function(e10, t4) {
        e10.framesetOk = false, e10._switchToTextParsing(t4, jo.RAWTEXT);
      })(e9, t3);
      break;
    case Po.SELECT:
      !(function(e10, t4) {
        e10._reconstructActiveFormattingElements(), e10._insertElement(t4, vo.HTML), e10.framesetOk = false, e10.insertionMode = e10.insertionMode === Rc.IN_TABLE || e10.insertionMode === Rc.IN_CAPTION || e10.insertionMode === Rc.IN_TABLE_BODY || e10.insertionMode === Rc.IN_ROW || e10.insertionMode === Rc.IN_CELL ? Rc.IN_SELECT_IN_TABLE : Rc.IN_SELECT;
      })(e9, t3);
      break;
    case Po.OPTION:
    case Po.OPTGROUP:
      !(function(e10, t4) {
        e10.openElements.currentTagId === Po.OPTION && e10.openElements.pop(), e10._reconstructActiveFormattingElements(), e10._insertElement(t4, vo.HTML);
      })(e9, t3);
      break;
    case Po.NOEMBED:
      sl(e9, t3);
      break;
    case Po.FRAMESET:
      !(function(e10, t4) {
        const n2 = e10.openElements.tryPeekProperlyNestedBodyElement();
        e10.framesetOk && n2 && (e10.treeAdapter.detachNode(n2), e10.openElements.popAllUpToHtmlElement(), e10._insertElement(t4, vo.HTML), e10.insertionMode = Rc.IN_FRAMESET);
      })(e9, t3);
      break;
    case Po.TEXTAREA:
      !(function(e10, t4) {
        e10._insertElement(t4, vo.HTML), e10.skipNextNewLine = true, e10.tokenizer.state = jo.RCDATA, e10.originalInsertionMode = e10.insertionMode, e10.framesetOk = false, e10.insertionMode = Rc.TEXT;
      })(e9, t3);
      break;
    case Po.NOSCRIPT:
      e9.options.scriptingEnabled ? sl(e9, t3) : al(e9, t3);
      break;
    case Po.PLAINTEXT:
      !(function(e10, t4) {
        e10.openElements.hasInButtonScope(Po.P) && e10._closePElement(), e10._insertElement(t4, vo.HTML), e10.tokenizer.state = jo.PLAINTEXT;
      })(e9, t3);
      break;
    case Po.COL:
    case Po.TH:
    case Po.TD:
    case Po.TR:
    case Po.HEAD:
    case Po.FRAME:
    case Po.TBODY:
    case Po.TFOOT:
    case Po.THEAD:
    case Po.CAPTION:
    case Po.COLGROUP:
      break;
    default:
      al(e9, t3);
  }
}
function cl(e9, t3) {
  const n2 = t3.tagName, r2 = t3.tagID;
  for (let t4 = e9.openElements.stackTop; t4 > 0; t4--) {
    const i2 = e9.openElements.items[t4], s2 = e9.openElements.tagIDs[t4];
    if (r2 === s2 && (r2 !== Po.UNKNOWN || e9.treeAdapter.getTagName(i2) === n2)) {
      e9.openElements.generateImpliedEndTagsWithExclusion(r2), e9.openElements.stackTop >= t4 && e9.openElements.shortenToLength(t4);
      break;
    }
    if (e9._isSpecialElement(i2, s2)) break;
  }
}
function ll(e9, t3) {
  switch (t3.tagID) {
    case Po.A:
    case Po.B:
    case Po.I:
    case Po.S:
    case Po.U:
    case Po.EM:
    case Po.TT:
    case Po.BIG:
    case Po.CODE:
    case Po.FONT:
    case Po.NOBR:
    case Po.SMALL:
    case Po.STRIKE:
    case Po.STRONG:
      qc(e9, t3);
      break;
    case Po.P:
      !(function(e10) {
        e10.openElements.hasInButtonScope(Po.P) || e10._insertFakeElement(Mo.P, Po.P), e10._closePElement();
      })(e9);
      break;
    case Po.DL:
    case Po.UL:
    case Po.OL:
    case Po.DIR:
    case Po.DIV:
    case Po.NAV:
    case Po.PRE:
    case Po.MAIN:
    case Po.MENU:
    case Po.ASIDE:
    case Po.BUTTON:
    case Po.CENTER:
    case Po.FIGURE:
    case Po.FOOTER:
    case Po.HEADER:
    case Po.HGROUP:
    case Po.DIALOG:
    case Po.ADDRESS:
    case Po.ARTICLE:
    case Po.DETAILS:
    case Po.SECTION:
    case Po.SUMMARY:
    case Po.LISTING:
    case Po.FIELDSET:
    case Po.BLOCKQUOTE:
    case Po.FIGCAPTION:
      !(function(e10, t4) {
        const n2 = t4.tagID;
        e10.openElements.hasInScope(n2) && (e10.openElements.generateImpliedEndTags(), e10.openElements.popUntilTagNamePopped(n2));
      })(e9, t3);
      break;
    case Po.LI:
      !(function(e10) {
        e10.openElements.hasInListItemScope(Po.LI) && (e10.openElements.generateImpliedEndTagsWithExclusion(Po.LI), e10.openElements.popUntilTagNamePopped(Po.LI));
      })(e9);
      break;
    case Po.DD:
    case Po.DT:
      !(function(e10, t4) {
        const n2 = t4.tagID;
        e10.openElements.hasInScope(n2) && (e10.openElements.generateImpliedEndTagsWithExclusion(n2), e10.openElements.popUntilTagNamePopped(n2));
      })(e9, t3);
      break;
    case Po.H1:
    case Po.H2:
    case Po.H3:
    case Po.H4:
    case Po.H5:
    case Po.H6:
      !(function(e10) {
        e10.openElements.hasNumberedHeaderInScope() && (e10.openElements.generateImpliedEndTags(), e10.openElements.popUntilNumberedHeaderPopped());
      })(e9);
      break;
    case Po.BR:
      !(function(e10) {
        e10._reconstructActiveFormattingElements(), e10._insertFakeElement(Mo.BR, Po.BR), e10.openElements.pop(), e10.framesetOk = false;
      })(e9);
      break;
    case Po.BODY:
      !(function(e10, t4) {
        if (e10.openElements.hasInScope(Po.BODY) && (e10.insertionMode = Rc.AFTER_BODY, e10.options.sourceCodeLocationInfo)) {
          const n2 = e10.openElements.tryPeekProperlyNestedBodyElement();
          n2 && e10._setEndLocation(n2, t4);
        }
      })(e9, t3);
      break;
    case Po.HTML:
      !(function(e10, t4) {
        e10.openElements.hasInScope(Po.BODY) && (e10.insertionMode = Rc.AFTER_BODY, Ll(e10, t4));
      })(e9, t3);
      break;
    case Po.FORM:
      !(function(e10) {
        const t4 = e10.openElements.tmplCount > 0, { formElement: n2 } = e10;
        t4 || (e10.formElement = null), (n2 || t4) && e10.openElements.hasInScope(Po.FORM) && (e10.openElements.generateImpliedEndTags(), t4 ? e10.openElements.popUntilTagNamePopped(Po.FORM) : n2 && e10.openElements.remove(n2));
      })(e9);
      break;
    case Po.APPLET:
    case Po.OBJECT:
    case Po.MARQUEE:
      !(function(e10, t4) {
        const n2 = t4.tagID;
        e10.openElements.hasInScope(n2) && (e10.openElements.generateImpliedEndTags(), e10.openElements.popUntilTagNamePopped(n2), e10.activeFormattingElements.clearToLastMarker());
      })(e9, t3);
      break;
    case Po.TEMPLATE:
      $c(e9, t3);
      break;
    default:
      cl(e9, t3);
  }
}
function hl(e9, t3) {
  e9.tmplInsertionModeStack.length > 0 ? yl(e9, t3) : jc(e9, t3);
}
function ul(e9, t3) {
  if (Pc.has(e9.openElements.currentTagId)) switch (e9.pendingCharacterTokens.length = 0, e9.hasNonWhitespacePendingCharacterToken = false, e9.originalInsertionMode = e9.insertionMode, e9.insertionMode = Rc.IN_TABLE_TEXT, t3.type) {
    case To.CHARACTER:
      ml(e9, t3);
      break;
    case To.WHITESPACE_CHARACTER:
      El(e9, t3);
  }
  else dl(e9, t3);
}
function pl(e9, t3) {
  switch (t3.tagID) {
    case Po.TD:
    case Po.TH:
    case Po.TR:
      !(function(e10, t4) {
        e10.openElements.clearBackToTableContext(), e10._insertFakeElement(Mo.TBODY, Po.TBODY), e10.insertionMode = Rc.IN_TABLE_BODY, Nl(e10, t4);
      })(e9, t3);
      break;
    case Po.STYLE:
    case Po.SCRIPT:
    case Po.TEMPLATE:
      Xc(e9, t3);
      break;
    case Po.COL:
      !(function(e10, t4) {
        e10.openElements.clearBackToTableContext(), e10._insertFakeElement(Mo.COLGROUP, Po.COLGROUP), e10.insertionMode = Rc.IN_COLUMN_GROUP, Al(e10, t4);
      })(e9, t3);
      break;
    case Po.FORM:
      !(function(e10, t4) {
        e10.formElement || 0 !== e10.openElements.tmplCount || (e10._insertElement(t4, vo.HTML), e10.formElement = e10.openElements.current, e10.openElements.pop());
      })(e9, t3);
      break;
    case Po.TABLE:
      !(function(e10, t4) {
        e10.openElements.hasInTableScope(Po.TABLE) && (e10.openElements.popUntilTagNamePopped(Po.TABLE), e10._resetInsertionMode(), e10._processStartTag(t4));
      })(e9, t3);
      break;
    case Po.TBODY:
    case Po.TFOOT:
    case Po.THEAD:
      !(function(e10, t4) {
        e10.openElements.clearBackToTableContext(), e10._insertElement(t4, vo.HTML), e10.insertionMode = Rc.IN_TABLE_BODY;
      })(e9, t3);
      break;
    case Po.INPUT:
      !(function(e10, t4) {
        il(t4) ? e10._appendElement(t4, vo.HTML) : dl(e10, t4), t4.ackSelfClosing = true;
      })(e9, t3);
      break;
    case Po.CAPTION:
      !(function(e10, t4) {
        e10.openElements.clearBackToTableContext(), e10.activeFormattingElements.insertMarker(), e10._insertElement(t4, vo.HTML), e10.insertionMode = Rc.IN_CAPTION;
      })(e9, t3);
      break;
    case Po.COLGROUP:
      !(function(e10, t4) {
        e10.openElements.clearBackToTableContext(), e10._insertElement(t4, vo.HTML), e10.insertionMode = Rc.IN_COLUMN_GROUP;
      })(e9, t3);
      break;
    default:
      dl(e9, t3);
  }
}
function fl(e9, t3) {
  switch (t3.tagID) {
    case Po.TABLE:
      e9.openElements.hasInTableScope(Po.TABLE) && (e9.openElements.popUntilTagNamePopped(Po.TABLE), e9._resetInsertionMode());
      break;
    case Po.TEMPLATE:
      $c(e9, t3);
      break;
    case Po.BODY:
    case Po.CAPTION:
    case Po.COL:
    case Po.COLGROUP:
    case Po.HTML:
    case Po.TBODY:
    case Po.TD:
    case Po.TFOOT:
    case Po.TH:
    case Po.THEAD:
    case Po.TR:
      break;
    default:
      dl(e9, t3);
  }
}
function dl(e9, t3) {
  const n2 = e9.fosterParentingEnabled;
  e9.fosterParentingEnabled = true, el(e9, t3), e9.fosterParentingEnabled = n2;
}
function El(e9, t3) {
  e9.pendingCharacterTokens.push(t3);
}
function ml(e9, t3) {
  e9.pendingCharacterTokens.push(t3), e9.hasNonWhitespacePendingCharacterToken = true;
}
function Tl(e9, t3) {
  let n2 = 0;
  if (e9.hasNonWhitespacePendingCharacterToken) for (; n2 < e9.pendingCharacterTokens.length; n2++) dl(e9, e9.pendingCharacterTokens[n2]);
  else for (; n2 < e9.pendingCharacterTokens.length; n2++) e9._insertCharacters(e9.pendingCharacterTokens[n2]);
  e9.insertionMode = e9.originalInsertionMode, e9._processToken(t3);
}
var _l = /* @__PURE__ */ new Set([Po.CAPTION, Po.COL, Po.COLGROUP, Po.TBODY, Po.TD, Po.TFOOT, Po.TH, Po.THEAD, Po.TR]);
function Al(e9, t3) {
  switch (t3.tagID) {
    case Po.HTML:
      ol(e9, t3);
      break;
    case Po.COL:
      e9._appendElement(t3, vo.HTML), t3.ackSelfClosing = true;
      break;
    case Po.TEMPLATE:
      Xc(e9, t3);
      break;
    default:
      gl(e9, t3);
  }
}
function gl(e9, t3) {
  e9.openElements.currentTagId === Po.COLGROUP && (e9.openElements.pop(), e9.insertionMode = Rc.IN_TABLE, e9._processToken(t3));
}
function Nl(e9, t3) {
  switch (t3.tagID) {
    case Po.TR:
      e9.openElements.clearBackToTableBodyContext(), e9._insertElement(t3, vo.HTML), e9.insertionMode = Rc.IN_ROW;
      break;
    case Po.TH:
    case Po.TD:
      e9.openElements.clearBackToTableBodyContext(), e9._insertFakeElement(Mo.TR, Po.TR), e9.insertionMode = Rc.IN_ROW, Il(e9, t3);
      break;
    case Po.CAPTION:
    case Po.COL:
    case Po.COLGROUP:
    case Po.TBODY:
    case Po.TFOOT:
    case Po.THEAD:
      e9.openElements.hasTableBodyContextInTableScope() && (e9.openElements.clearBackToTableBodyContext(), e9.openElements.pop(), e9.insertionMode = Rc.IN_TABLE, pl(e9, t3));
      break;
    default:
      pl(e9, t3);
  }
}
function Cl(e9, t3) {
  const n2 = t3.tagID;
  switch (t3.tagID) {
    case Po.TBODY:
    case Po.TFOOT:
    case Po.THEAD:
      e9.openElements.hasInTableScope(n2) && (e9.openElements.clearBackToTableBodyContext(), e9.openElements.pop(), e9.insertionMode = Rc.IN_TABLE);
      break;
    case Po.TABLE:
      e9.openElements.hasTableBodyContextInTableScope() && (e9.openElements.clearBackToTableBodyContext(), e9.openElements.pop(), e9.insertionMode = Rc.IN_TABLE, fl(e9, t3));
      break;
    case Po.BODY:
    case Po.CAPTION:
    case Po.COL:
    case Po.COLGROUP:
    case Po.HTML:
    case Po.TD:
    case Po.TH:
    case Po.TR:
      break;
    default:
      fl(e9, t3);
  }
}
function Il(e9, t3) {
  switch (t3.tagID) {
    case Po.TH:
    case Po.TD:
      e9.openElements.clearBackToTableRowContext(), e9._insertElement(t3, vo.HTML), e9.insertionMode = Rc.IN_CELL, e9.activeFormattingElements.insertMarker();
      break;
    case Po.CAPTION:
    case Po.COL:
    case Po.COLGROUP:
    case Po.TBODY:
    case Po.TFOOT:
    case Po.THEAD:
    case Po.TR:
      e9.openElements.hasInTableScope(Po.TR) && (e9.openElements.clearBackToTableRowContext(), e9.openElements.pop(), e9.insertionMode = Rc.IN_TABLE_BODY, Nl(e9, t3));
      break;
    default:
      pl(e9, t3);
  }
}
function Sl(e9, t3) {
  switch (t3.tagID) {
    case Po.TR:
      e9.openElements.hasInTableScope(Po.TR) && (e9.openElements.clearBackToTableRowContext(), e9.openElements.pop(), e9.insertionMode = Rc.IN_TABLE_BODY);
      break;
    case Po.TABLE:
      e9.openElements.hasInTableScope(Po.TR) && (e9.openElements.clearBackToTableRowContext(), e9.openElements.pop(), e9.insertionMode = Rc.IN_TABLE_BODY, Cl(e9, t3));
      break;
    case Po.TBODY:
    case Po.TFOOT:
    case Po.THEAD:
      (e9.openElements.hasInTableScope(t3.tagID) || e9.openElements.hasInTableScope(Po.TR)) && (e9.openElements.clearBackToTableRowContext(), e9.openElements.pop(), e9.insertionMode = Rc.IN_TABLE_BODY, Cl(e9, t3));
      break;
    case Po.BODY:
    case Po.CAPTION:
    case Po.COL:
    case Po.COLGROUP:
    case Po.HTML:
    case Po.TD:
    case Po.TH:
      break;
    default:
      fl(e9, t3);
  }
}
function bl(e9, t3) {
  switch (t3.tagID) {
    case Po.HTML:
      ol(e9, t3);
      break;
    case Po.OPTION:
      e9.openElements.currentTagId === Po.OPTION && e9.openElements.pop(), e9._insertElement(t3, vo.HTML);
      break;
    case Po.OPTGROUP:
      e9.openElements.currentTagId === Po.OPTION && e9.openElements.pop(), e9.openElements.currentTagId === Po.OPTGROUP && e9.openElements.pop(), e9._insertElement(t3, vo.HTML);
      break;
    case Po.INPUT:
    case Po.KEYGEN:
    case Po.TEXTAREA:
    case Po.SELECT:
      e9.openElements.hasInSelectScope(Po.SELECT) && (e9.openElements.popUntilTagNamePopped(Po.SELECT), e9._resetInsertionMode(), t3.tagID !== Po.SELECT && e9._processStartTag(t3));
      break;
    case Po.SCRIPT:
    case Po.TEMPLATE:
      Xc(e9, t3);
  }
}
function Ol(e9, t3) {
  switch (t3.tagID) {
    case Po.OPTGROUP:
      e9.openElements.stackTop > 0 && e9.openElements.currentTagId === Po.OPTION && e9.openElements.tagIDs[e9.openElements.stackTop - 1] === Po.OPTGROUP && e9.openElements.pop(), e9.openElements.currentTagId === Po.OPTGROUP && e9.openElements.pop();
      break;
    case Po.OPTION:
      e9.openElements.currentTagId === Po.OPTION && e9.openElements.pop();
      break;
    case Po.SELECT:
      e9.openElements.hasInSelectScope(Po.SELECT) && (e9.openElements.popUntilTagNamePopped(Po.SELECT), e9._resetInsertionMode());
      break;
    case Po.TEMPLATE:
      $c(e9, t3);
  }
}
function yl(e9, t3) {
  e9.openElements.tmplCount > 0 ? (e9.openElements.popUntilTagNamePopped(Po.TEMPLATE), e9.activeFormattingElements.clearToLastMarker(), e9.tmplInsertionModeStack.shift(), e9._resetInsertionMode(), e9.onEof(t3)) : jc(e9, t3);
}
function Ll(e9, t3) {
  var n2;
  if (t3.tagID === Po.HTML) {
    if (e9.fragmentContext || (e9.insertionMode = Rc.AFTER_AFTER_BODY), e9.options.sourceCodeLocationInfo && e9.openElements.tagIDs[0] === Po.HTML) {
      e9._setEndLocation(e9.openElements.items[0], t3);
      const r2 = e9.openElements.items[1];
      r2 && !(null === (n2 = e9.treeAdapter.getNodeSourceCodeLocation(r2)) || void 0 === n2 ? void 0 : n2.endTag) && e9._setEndLocation(r2, t3);
    }
  } else kl(e9, t3);
}
function kl(e9, t3) {
  e9.insertionMode = Rc.IN_BODY, el(e9, t3);
}
function vl(e9, t3) {
  e9.insertionMode = Rc.IN_BODY, el(e9, t3);
}
function Dl(e9) {
  for (; e9.treeAdapter.getNamespaceURI(e9.openElements.current) !== vo.HTML && !e9._isIntegrationPoint(e9.openElements.currentTagId, e9.openElements.current); ) e9.openElements.pop();
}
var Rl = Ke((function(e9, t3) {
  Object.defineProperty(t3, "__esModule", { value: true }), t3.escapeText = t3.escapeAttribute = t3.escapeUTF8 = t3.escape = t3.encodeXML = t3.getCodePoint = t3.xmlReplacer = void 0, t3.xmlReplacer = /["&'<>$\x80-\uFFFF]/g;
  var n2 = /* @__PURE__ */ new Map([[34, "&quot;"], [38, "&amp;"], [39, "&apos;"], [60, "&lt;"], [62, "&gt;"]]);
  function r2(e10) {
    for (var r3, i3 = "", s2 = 0; null !== (r3 = t3.xmlReplacer.exec(e10)); ) {
      var a2 = r3.index, o2 = e10.charCodeAt(a2), c2 = n2.get(o2);
      void 0 !== c2 ? (i3 += e10.substring(s2, a2) + c2, s2 = a2 + 1) : (i3 += "".concat(e10.substring(s2, a2), "&#x").concat((0, t3.getCodePoint)(e10, a2).toString(16), ";"), s2 = t3.xmlReplacer.lastIndex += Number(55296 == (64512 & o2)));
    }
    return i3 + e10.substr(s2);
  }
  function i2(e10, t4) {
    return function(n3) {
      for (var r3, i3 = 0, s2 = ""; r3 = e10.exec(n3); ) i3 !== r3.index && (s2 += n3.substring(i3, r3.index)), s2 += t4.get(r3[0].charCodeAt(0)), i3 = r3.index + 1;
      return s2 + n3.substring(i3);
    };
  }
  t3.getCodePoint = null != String.prototype.codePointAt ? function(e10, t4) {
    return e10.codePointAt(t4);
  } : function(e10, t4) {
    return 55296 == (64512 & e10.charCodeAt(t4)) ? 1024 * (e10.charCodeAt(t4) - 55296) + e10.charCodeAt(t4 + 1) - 56320 + 65536 : e10.charCodeAt(t4);
  }, t3.encodeXML = r2, t3.escape = r2, t3.escapeUTF8 = i2(/[&<>'"]/g, n2), t3.escapeAttribute = i2(/["&\u00A0]/g, /* @__PURE__ */ new Map([[34, "&quot;"], [38, "&amp;"], [160, "&nbsp;"]])), t3.escapeText = i2(/[&<>\u00A0]/g, /* @__PURE__ */ new Map([[38, "&amp;"], [60, "&lt;"], [62, "&gt;"], [160, "&nbsp;"]]));
}));
qe(Rl);
var Ml = Rl.escapeText;
var Pl = Rl.escapeAttribute;
Rl.escapeUTF8, Rl.escape, Rl.encodeXML, Rl.getCodePoint, Rl.xmlReplacer;
var xl = /* @__PURE__ */ new Set([Mo.AREA, Mo.BASE, Mo.BASEFONT, Mo.BGSOUND, Mo.BR, Mo.COL, Mo.EMBED, Mo.FRAME, Mo.HR, Mo.IMG, Mo.INPUT, Mo.KEYGEN, Mo.LINK, Mo.META, Mo.PARAM, Mo.SOURCE, Mo.TRACK, Mo.WBR]);
var wl = { treeAdapter: Ec, scriptingEnabled: true };
function Bl(e9, t3) {
  return Fl(e9, { ...wl, ...t3 });
}
function Fl(e9, t3) {
  return t3.treeAdapter.isElementNode(e9) ? (function(e10, t4) {
    const n2 = t4.treeAdapter.getTagName(e10);
    return `<${n2}${(function(e11, { treeAdapter: t5 }) {
      let n3 = "";
      for (const r2 of t5.getAttrList(e11)) {
        if (n3 += " ", r2.namespace) switch (r2.namespace) {
          case vo.XML:
            n3 += `xml:${r2.name}`;
            break;
          case vo.XMLNS:
            "xmlns" !== r2.name && (n3 += "xmlns:"), n3 += r2.name;
            break;
          case vo.XLINK:
            n3 += `xlink:${r2.name}`;
            break;
          default:
            n3 += `${r2.prefix}:${r2.name}`;
        }
        else n3 += r2.name;
        n3 += `="${Pl(r2.value)}"`;
      }
      return n3;
    })(e10, t4)}>${(function(e11, t5) {
      return t5.treeAdapter.isElementNode(e11) && t5.treeAdapter.getNamespaceURI(e11) === vo.HTML && xl.has(t5.treeAdapter.getTagName(e11));
    })(e10, t4) ? "" : `${(function(e11, t5) {
      let n3 = "";
      const r2 = t5.treeAdapter.isElementNode(e11) && t5.treeAdapter.getTagName(e11) === Mo.TEMPLATE && t5.treeAdapter.getNamespaceURI(e11) === vo.HTML ? t5.treeAdapter.getTemplateContent(e11) : e11, i2 = t5.treeAdapter.getChildNodes(r2);
      if (i2) for (const e12 of i2) n3 += Fl(e12, t5);
      return n3;
    })(e10, t4)}</${n2}>`}`;
  })(e9, t3) : t3.treeAdapter.isTextNode(e9) ? (function(e10, t4) {
    const { treeAdapter: n2 } = t4, r2 = n2.getTextNodeContent(e10), i2 = n2.getParentNode(e10), s2 = i2 && n2.isElementNode(i2) && n2.getTagName(i2);
    return s2 && n2.getNamespaceURI(i2) === vo.HTML && (a2 = s2, o2 = t4.scriptingEnabled, Yo.has(a2) || o2 && a2 === Mo.NOSCRIPT) ? r2 : Ml(r2);
    var a2, o2;
  })(e9, t3) : t3.treeAdapter.isCommentNode(e9) ? (function(e10, { treeAdapter: t4 }) {
    return `<!--${t4.getCommentNodeContent(e10)}-->`;
  })(e9, t3) : t3.treeAdapter.isDocumentTypeNode(e9) ? (function(e10, { treeAdapter: t4 }) {
    return `<!DOCTYPE ${t4.getDocumentTypeNodeName(e10)}>`;
  })(e9, t3) : "";
}
function Ul(e9) {
  return new m(e9);
}
function Hl(e9) {
  const t3 = e9.includes('"') ? "'" : '"';
  return t3 + e9 + t3;
}
var Gl = { isCommentNode: O, isElementNode: I, isTextNode: b, createDocument() {
  const e9 = new N([]);
  return e9["x-mode"] = Ro.NO_QUIRKS, e9;
}, createDocumentFragment: () => new N([]), createElement(e9, t3, n2) {
  const r2 = /* @__PURE__ */ Object.create(null), i2 = /* @__PURE__ */ Object.create(null), s2 = /* @__PURE__ */ Object.create(null);
  for (let e10 = 0; e10 < n2.length; e10++) {
    const t4 = n2[e10].name;
    r2[t4] = n2[e10].value, i2[t4] = n2[e10].namespace, s2[t4] = n2[e10].prefix;
  }
  const a2 = new C(e9, r2, []);
  return a2.namespace = t3, a2["x-attribsNamespace"] = i2, a2["x-attribsPrefix"] = s2, a2;
}, createCommentNode: (e9) => new T(e9), appendChild(e9, t3) {
  const n2 = e9.children[e9.children.length - 1];
  n2 && (n2.next = t3, t3.prev = n2), e9.children.push(t3), t3.parent = e9;
}, insertBefore(e9, t3, n2) {
  const r2 = e9.children.indexOf(n2), { prev: i2 } = n2;
  i2 && (i2.next = t3, t3.prev = i2), n2.prev = t3, t3.next = n2, e9.children.splice(r2, 0, t3), t3.parent = e9;
}, setTemplateContent(e9, t3) {
  Gl.appendChild(e9, t3);
}, getTemplateContent: (e9) => e9.children[0], setDocumentType(e9, t3, n2, r2) {
  const i2 = (function(e10, t4, n3) {
    let r3 = "!DOCTYPE ";
    return e10 && (r3 += e10), t4 ? r3 += ` PUBLIC ${Hl(t4)}` : n3 && (r3 += " SYSTEM"), n3 && (r3 += ` ${Hl(n3)}`), r3;
  })(t3, n2, r2);
  let s2 = e9.children.find(((e10) => y(e10) && "!doctype" === e10.name));
  s2 ? s2.data = null != i2 ? i2 : null : (s2 = new _("!doctype", i2), Gl.appendChild(e9, s2)), s2["x-name"] = null != t3 ? t3 : void 0, s2["x-publicId"] = null != n2 ? n2 : void 0, s2["x-systemId"] = null != r2 ? r2 : void 0;
}, setDocumentMode(e9, t3) {
  e9["x-mode"] = t3;
}, getDocumentMode: (e9) => e9["x-mode"], detachNode(e9) {
  if (e9.parent) {
    const t3 = e9.parent.children.indexOf(e9), { prev: n2, next: r2 } = e9;
    e9.prev = null, e9.next = null, n2 && (n2.next = r2), r2 && (r2.prev = n2), e9.parent.children.splice(t3, 1), e9.parent = null;
  }
}, insertText(e9, t3) {
  const n2 = e9.children[e9.children.length - 1];
  n2 && b(n2) ? n2.data += t3 : Gl.appendChild(e9, Ul(t3));
}, insertTextBefore(e9, t3, n2) {
  const r2 = e9.children[e9.children.indexOf(n2) - 1];
  r2 && b(r2) ? r2.data += t3 : Gl.insertBefore(e9, Ul(t3), n2);
}, adoptAttributes(e9, t3) {
  for (let n2 = 0; n2 < t3.length; n2++) {
    const r2 = t3[n2].name;
    void 0 === e9.attribs[r2] && (e9.attribs[r2] = t3[n2].value, e9["x-attribsNamespace"][r2] = t3[n2].namespace, e9["x-attribsPrefix"][r2] = t3[n2].prefix);
  }
}, getFirstChild: (e9) => e9.children[0], getChildNodes: (e9) => e9.children, getParentNode: (e9) => e9.parent, getAttrList: (e9) => e9.attributes, getTagName: (e9) => e9.name, getNamespaceURI: (e9) => e9.namespace, getTextNodeContent: (e9) => e9.data, getCommentNodeContent: (e9) => e9.data, getDocumentTypeNodeName(e9) {
  var t3;
  return null !== (t3 = e9["x-name"]) && void 0 !== t3 ? t3 : "";
}, getDocumentTypeNodePublicId(e9) {
  var t3;
  return null !== (t3 = e9["x-publicId"]) && void 0 !== t3 ? t3 : "";
}, getDocumentTypeNodeSystemId(e9) {
  var t3;
  return null !== (t3 = e9["x-systemId"]) && void 0 !== t3 ? t3 : "";
}, isDocumentTypeNode: (e9) => y(e9) && "!doctype" === e9.name, setNodeSourceCodeLocation(e9, t3) {
  t3 && (e9.startIndex = t3.startOffset, e9.endIndex = t3.endOffset), e9.sourceCodeLocation = t3;
}, getNodeSourceCodeLocation: (e9) => e9.sourceCodeLocation, updateNodeSourceCodeLocation(e9, t3) {
  null != t3.endOffset && (e9.endIndex = t3.endOffset), e9.sourceCodeLocation = { ...e9.sourceCodeLocation, ...t3 };
} };
var Yl = function(e9, t3, n2) {
  if (n2 || 2 === arguments.length) for (var r2, i2 = 0, s2 = t3.length; i2 < s2; i2++) !r2 && i2 in t3 || (r2 || (r2 = Array.prototype.slice.call(t3, 0, i2)), r2[i2] = t3[i2]);
  return e9.concat(r2 || Array.prototype.slice.call(t3));
};
function ql(e9, t3, n2, r2) {
  var i2 = { scriptingEnabled: "boolean" != typeof t3.scriptingEnabled || t3.scriptingEnabled, treeAdapter: Gl, sourceCodeLocationInfo: t3.sourceCodeLocationInfo };
  return n2 ? (function(e10, t4) {
    return wc.parse(e10, t4);
  })(e9, i2) : (function(e10, t4, n3) {
    "string" == typeof e10 && (n3 = t4, t4 = e10, e10 = null);
    const r3 = wc.getFragmentParser(e10, n3);
    return r3.tokenizer.write(t4, true), r3.getFragment();
  })(r2, e9, i2);
}
var Kl;
var jl;
var Vl;
var Wl = { treeAdapter: Gl };
function Ql(e9) {
  return e9 === Kl.Space || e9 === Kl.NewLine || e9 === Kl.Tab || e9 === Kl.FormFeed || e9 === Kl.CarriageReturn;
}
function Xl(e9) {
  return e9 === Kl.Slash || e9 === Kl.Gt || Ql(e9);
}
function $l(e9) {
  return e9 >= Kl.Zero && e9 <= Kl.Nine;
}
!(function(e9) {
  e9[e9.Tab = 9] = "Tab", e9[e9.NewLine = 10] = "NewLine", e9[e9.FormFeed = 12] = "FormFeed", e9[e9.CarriageReturn = 13] = "CarriageReturn", e9[e9.Space = 32] = "Space", e9[e9.ExclamationMark = 33] = "ExclamationMark", e9[e9.Num = 35] = "Num", e9[e9.Amp = 38] = "Amp", e9[e9.SingleQuote = 39] = "SingleQuote", e9[e9.DoubleQuote = 34] = "DoubleQuote", e9[e9.Dash = 45] = "Dash", e9[e9.Slash = 47] = "Slash", e9[e9.Zero = 48] = "Zero", e9[e9.Nine = 57] = "Nine", e9[e9.Semi = 59] = "Semi", e9[e9.Lt = 60] = "Lt", e9[e9.Eq = 61] = "Eq", e9[e9.Gt = 62] = "Gt", e9[e9.Questionmark = 63] = "Questionmark", e9[e9.UpperA = 65] = "UpperA", e9[e9.LowerA = 97] = "LowerA", e9[e9.UpperF = 70] = "UpperF", e9[e9.LowerF = 102] = "LowerF", e9[e9.UpperZ = 90] = "UpperZ", e9[e9.LowerZ = 122] = "LowerZ", e9[e9.LowerX = 120] = "LowerX", e9[e9.OpeningSquareBracket = 91] = "OpeningSquareBracket";
})(Kl || (Kl = {})), (function(e9) {
  e9[e9.Text = 1] = "Text", e9[e9.BeforeTagName = 2] = "BeforeTagName", e9[e9.InTagName = 3] = "InTagName", e9[e9.InSelfClosingTag = 4] = "InSelfClosingTag", e9[e9.BeforeClosingTagName = 5] = "BeforeClosingTagName", e9[e9.InClosingTagName = 6] = "InClosingTagName", e9[e9.AfterClosingTagName = 7] = "AfterClosingTagName", e9[e9.BeforeAttributeName = 8] = "BeforeAttributeName", e9[e9.InAttributeName = 9] = "InAttributeName", e9[e9.AfterAttributeName = 10] = "AfterAttributeName", e9[e9.BeforeAttributeValue = 11] = "BeforeAttributeValue", e9[e9.InAttributeValueDq = 12] = "InAttributeValueDq", e9[e9.InAttributeValueSq = 13] = "InAttributeValueSq", e9[e9.InAttributeValueNq = 14] = "InAttributeValueNq", e9[e9.BeforeDeclaration = 15] = "BeforeDeclaration", e9[e9.InDeclaration = 16] = "InDeclaration", e9[e9.InProcessingInstruction = 17] = "InProcessingInstruction", e9[e9.BeforeComment = 18] = "BeforeComment", e9[e9.CDATASequence = 19] = "CDATASequence", e9[e9.InSpecialComment = 20] = "InSpecialComment", e9[e9.InCommentLike = 21] = "InCommentLike", e9[e9.BeforeSpecialS = 22] = "BeforeSpecialS", e9[e9.SpecialStartSequence = 23] = "SpecialStartSequence", e9[e9.InSpecialTag = 24] = "InSpecialTag", e9[e9.BeforeEntity = 25] = "BeforeEntity", e9[e9.BeforeNumericEntity = 26] = "BeforeNumericEntity", e9[e9.InNamedEntity = 27] = "InNamedEntity", e9[e9.InNumericEntity = 28] = "InNumericEntity", e9[e9.InHexEntity = 29] = "InHexEntity";
})(jl || (jl = {})), (function(e9) {
  e9[e9.NoValue = 0] = "NoValue", e9[e9.Unquoted = 1] = "Unquoted", e9[e9.Single = 2] = "Single", e9[e9.Double = 3] = "Double";
})(Vl || (Vl = {}));
var zl = { Cdata: new Uint8Array([67, 68, 65, 84, 65, 91]), CdataEnd: new Uint8Array([93, 93, 62]), CommentEnd: new Uint8Array([45, 45, 62]), ScriptEnd: new Uint8Array([60, 47, 115, 99, 114, 105, 112, 116]), StyleEnd: new Uint8Array([60, 47, 115, 116, 121, 108, 101]), TitleEnd: new Uint8Array([60, 47, 116, 105, 116, 108, 101]) };
var Jl = class {
  constructor({ xmlMode: e9 = false, decodeEntities: t3 = true }, n2) {
    this.cbs = n2, this.state = jl.Text, this.buffer = "", this.sectionStart = 0, this.index = 0, this.baseState = jl.Text, this.isSpecial = false, this.running = true, this.offset = 0, this.sequenceIndex = 0, this.trieIndex = 0, this.trieCurrent = 0, this.entityResult = 0, this.entityExcess = 0, this.xmlMode = e9, this.decodeEntities = t3, this.entityTrie = e9 ? xo : wo;
  }
  reset() {
    this.state = jl.Text, this.buffer = "", this.sectionStart = 0, this.index = 0, this.baseState = jl.Text, this.currentSequence = void 0, this.running = true, this.offset = 0;
  }
  write(e9) {
    this.offset += this.buffer.length, this.buffer = e9, this.parse();
  }
  end() {
    this.running && this.finish();
  }
  pause() {
    this.running = false;
  }
  resume() {
    this.running = true, this.index < this.buffer.length + this.offset && this.parse();
  }
  getIndex() {
    return this.index;
  }
  getSectionStart() {
    return this.sectionStart;
  }
  stateText(e9) {
    e9 === Kl.Lt || !this.decodeEntities && this.fastForwardTo(Kl.Lt) ? (this.index > this.sectionStart && this.cbs.ontext(this.sectionStart, this.index), this.state = jl.BeforeTagName, this.sectionStart = this.index) : this.decodeEntities && e9 === Kl.Amp && (this.state = jl.BeforeEntity);
  }
  stateSpecialStartSequence(e9) {
    const t3 = this.sequenceIndex === this.currentSequence.length;
    if (t3 ? Xl(e9) : (32 | e9) === this.currentSequence[this.sequenceIndex]) {
      if (!t3) return void this.sequenceIndex++;
    } else this.isSpecial = false;
    this.sequenceIndex = 0, this.state = jl.InTagName, this.stateInTagName(e9);
  }
  stateInSpecialTag(e9) {
    if (this.sequenceIndex === this.currentSequence.length) {
      if (e9 === Kl.Gt || Ql(e9)) {
        const t3 = this.index - this.currentSequence.length;
        if (this.sectionStart < t3) {
          const e10 = this.index;
          this.index = t3, this.cbs.ontext(this.sectionStart, t3), this.index = e10;
        }
        return this.isSpecial = false, this.sectionStart = t3 + 2, void this.stateInClosingTagName(e9);
      }
      this.sequenceIndex = 0;
    }
    (32 | e9) === this.currentSequence[this.sequenceIndex] ? this.sequenceIndex += 1 : 0 === this.sequenceIndex ? this.currentSequence === zl.TitleEnd ? this.decodeEntities && e9 === Kl.Amp && (this.state = jl.BeforeEntity) : this.fastForwardTo(Kl.Lt) && (this.sequenceIndex = 1) : this.sequenceIndex = Number(e9 === Kl.Lt);
  }
  stateCDATASequence(e9) {
    e9 === zl.Cdata[this.sequenceIndex] ? ++this.sequenceIndex === zl.Cdata.length && (this.state = jl.InCommentLike, this.currentSequence = zl.CdataEnd, this.sequenceIndex = 0, this.sectionStart = this.index + 1) : (this.sequenceIndex = 0, this.state = jl.InDeclaration, this.stateInDeclaration(e9));
  }
  fastForwardTo(e9) {
    for (; ++this.index < this.buffer.length + this.offset; ) if (this.buffer.charCodeAt(this.index - this.offset) === e9) return true;
    return this.index = this.buffer.length + this.offset - 1, false;
  }
  stateInCommentLike(e9) {
    e9 === this.currentSequence[this.sequenceIndex] ? ++this.sequenceIndex === this.currentSequence.length && (this.currentSequence === zl.CdataEnd ? this.cbs.oncdata(this.sectionStart, this.index, 2) : this.cbs.oncomment(this.sectionStart, this.index, 2), this.sequenceIndex = 0, this.sectionStart = this.index + 1, this.state = jl.Text) : 0 === this.sequenceIndex ? this.fastForwardTo(this.currentSequence[0]) && (this.sequenceIndex = 1) : e9 !== this.currentSequence[this.sequenceIndex - 1] && (this.sequenceIndex = 0);
  }
  isTagStartChar(e9) {
    return this.xmlMode ? !Xl(e9) : (function(e10) {
      return e10 >= Kl.LowerA && e10 <= Kl.LowerZ || e10 >= Kl.UpperA && e10 <= Kl.UpperZ;
    })(e9);
  }
  startSpecial(e9, t3) {
    this.isSpecial = true, this.currentSequence = e9, this.sequenceIndex = t3, this.state = jl.SpecialStartSequence;
  }
  stateBeforeTagName(e9) {
    if (e9 === Kl.ExclamationMark) this.state = jl.BeforeDeclaration, this.sectionStart = this.index + 1;
    else if (e9 === Kl.Questionmark) this.state = jl.InProcessingInstruction, this.sectionStart = this.index + 1;
    else if (this.isTagStartChar(e9)) {
      const t3 = 32 | e9;
      this.sectionStart = this.index, this.xmlMode || t3 !== zl.TitleEnd[2] ? this.state = this.xmlMode || t3 !== zl.ScriptEnd[2] ? jl.InTagName : jl.BeforeSpecialS : this.startSpecial(zl.TitleEnd, 3);
    } else e9 === Kl.Slash ? this.state = jl.BeforeClosingTagName : (this.state = jl.Text, this.stateText(e9));
  }
  stateInTagName(e9) {
    Xl(e9) && (this.cbs.onopentagname(this.sectionStart, this.index), this.sectionStart = -1, this.state = jl.BeforeAttributeName, this.stateBeforeAttributeName(e9));
  }
  stateBeforeClosingTagName(e9) {
    Ql(e9) || (e9 === Kl.Gt ? this.state = jl.Text : (this.state = this.isTagStartChar(e9) ? jl.InClosingTagName : jl.InSpecialComment, this.sectionStart = this.index));
  }
  stateInClosingTagName(e9) {
    (e9 === Kl.Gt || Ql(e9)) && (this.cbs.onclosetag(this.sectionStart, this.index), this.sectionStart = -1, this.state = jl.AfterClosingTagName, this.stateAfterClosingTagName(e9));
  }
  stateAfterClosingTagName(e9) {
    (e9 === Kl.Gt || this.fastForwardTo(Kl.Gt)) && (this.state = jl.Text, this.sectionStart = this.index + 1);
  }
  stateBeforeAttributeName(e9) {
    e9 === Kl.Gt ? (this.cbs.onopentagend(this.index), this.isSpecial ? (this.state = jl.InSpecialTag, this.sequenceIndex = 0) : this.state = jl.Text, this.baseState = this.state, this.sectionStart = this.index + 1) : e9 === Kl.Slash ? this.state = jl.InSelfClosingTag : Ql(e9) || (this.state = jl.InAttributeName, this.sectionStart = this.index);
  }
  stateInSelfClosingTag(e9) {
    e9 === Kl.Gt ? (this.cbs.onselfclosingtag(this.index), this.state = jl.Text, this.baseState = jl.Text, this.sectionStart = this.index + 1, this.isSpecial = false) : Ql(e9) || (this.state = jl.BeforeAttributeName, this.stateBeforeAttributeName(e9));
  }
  stateInAttributeName(e9) {
    (e9 === Kl.Eq || Xl(e9)) && (this.cbs.onattribname(this.sectionStart, this.index), this.sectionStart = -1, this.state = jl.AfterAttributeName, this.stateAfterAttributeName(e9));
  }
  stateAfterAttributeName(e9) {
    e9 === Kl.Eq ? this.state = jl.BeforeAttributeValue : e9 === Kl.Slash || e9 === Kl.Gt ? (this.cbs.onattribend(Vl.NoValue, this.index), this.state = jl.BeforeAttributeName, this.stateBeforeAttributeName(e9)) : Ql(e9) || (this.cbs.onattribend(Vl.NoValue, this.index), this.state = jl.InAttributeName, this.sectionStart = this.index);
  }
  stateBeforeAttributeValue(e9) {
    e9 === Kl.DoubleQuote ? (this.state = jl.InAttributeValueDq, this.sectionStart = this.index + 1) : e9 === Kl.SingleQuote ? (this.state = jl.InAttributeValueSq, this.sectionStart = this.index + 1) : Ql(e9) || (this.sectionStart = this.index, this.state = jl.InAttributeValueNq, this.stateInAttributeValueNoQuotes(e9));
  }
  handleInAttributeValue(e9, t3) {
    e9 === t3 || !this.decodeEntities && this.fastForwardTo(t3) ? (this.cbs.onattribdata(this.sectionStart, this.index), this.sectionStart = -1, this.cbs.onattribend(t3 === Kl.DoubleQuote ? Vl.Double : Vl.Single, this.index), this.state = jl.BeforeAttributeName) : this.decodeEntities && e9 === Kl.Amp && (this.baseState = this.state, this.state = jl.BeforeEntity);
  }
  stateInAttributeValueDoubleQuotes(e9) {
    this.handleInAttributeValue(e9, Kl.DoubleQuote);
  }
  stateInAttributeValueSingleQuotes(e9) {
    this.handleInAttributeValue(e9, Kl.SingleQuote);
  }
  stateInAttributeValueNoQuotes(e9) {
    Ql(e9) || e9 === Kl.Gt ? (this.cbs.onattribdata(this.sectionStart, this.index), this.sectionStart = -1, this.cbs.onattribend(Vl.Unquoted, this.index), this.state = jl.BeforeAttributeName, this.stateBeforeAttributeName(e9)) : this.decodeEntities && e9 === Kl.Amp && (this.baseState = this.state, this.state = jl.BeforeEntity);
  }
  stateBeforeDeclaration(e9) {
    e9 === Kl.OpeningSquareBracket ? (this.state = jl.CDATASequence, this.sequenceIndex = 0) : this.state = e9 === Kl.Dash ? jl.BeforeComment : jl.InDeclaration;
  }
  stateInDeclaration(e9) {
    (e9 === Kl.Gt || this.fastForwardTo(Kl.Gt)) && (this.cbs.ondeclaration(this.sectionStart, this.index), this.state = jl.Text, this.sectionStart = this.index + 1);
  }
  stateInProcessingInstruction(e9) {
    (e9 === Kl.Gt || this.fastForwardTo(Kl.Gt)) && (this.cbs.onprocessinginstruction(this.sectionStart, this.index), this.state = jl.Text, this.sectionStart = this.index + 1);
  }
  stateBeforeComment(e9) {
    e9 === Kl.Dash ? (this.state = jl.InCommentLike, this.currentSequence = zl.CommentEnd, this.sequenceIndex = 2, this.sectionStart = this.index + 1) : this.state = jl.InDeclaration;
  }
  stateInSpecialComment(e9) {
    (e9 === Kl.Gt || this.fastForwardTo(Kl.Gt)) && (this.cbs.oncomment(this.sectionStart, this.index, 0), this.state = jl.Text, this.sectionStart = this.index + 1);
  }
  stateBeforeSpecialS(e9) {
    const t3 = 32 | e9;
    t3 === zl.ScriptEnd[3] ? this.startSpecial(zl.ScriptEnd, 4) : t3 === zl.StyleEnd[3] ? this.startSpecial(zl.StyleEnd, 4) : (this.state = jl.InTagName, this.stateInTagName(e9));
  }
  stateBeforeEntity(e9) {
    this.entityExcess = 1, this.entityResult = 0, e9 === Kl.Num ? this.state = jl.BeforeNumericEntity : e9 === Kl.Amp || (this.trieIndex = 0, this.trieCurrent = this.entityTrie[0], this.state = jl.InNamedEntity, this.stateInNamedEntity(e9));
  }
  stateInNamedEntity(e9) {
    if (this.entityExcess += 1, this.trieIndex = Oo(this.entityTrie, this.trieCurrent, this.trieIndex + 1, e9), this.trieIndex < 0) return this.emitNamedEntity(), void this.index--;
    this.trieCurrent = this.entityTrie[this.trieIndex];
    const t3 = this.trieCurrent & yo.VALUE_LENGTH;
    if (t3) {
      const n2 = (t3 >> 14) - 1;
      if (this.allowLegacyEntity() || e9 === Kl.Semi) {
        const e10 = this.index - this.entityExcess + 1;
        e10 > this.sectionStart && this.emitPartial(this.sectionStart, e10), this.entityResult = this.trieIndex, this.trieIndex += n2, this.entityExcess = 0, this.sectionStart = this.index + 1, 0 === n2 && this.emitNamedEntity();
      } else this.trieIndex += n2;
    }
  }
  emitNamedEntity() {
    if (this.state = this.baseState, 0 === this.entityResult) return;
    switch ((this.entityTrie[this.entityResult] & yo.VALUE_LENGTH) >> 14) {
      case 1:
        this.emitCodePoint(this.entityTrie[this.entityResult] & ~yo.VALUE_LENGTH);
        break;
      case 2:
        this.emitCodePoint(this.entityTrie[this.entityResult + 1]);
        break;
      case 3:
        this.emitCodePoint(this.entityTrie[this.entityResult + 1]), this.emitCodePoint(this.entityTrie[this.entityResult + 2]);
    }
  }
  stateBeforeNumericEntity(e9) {
    (32 | e9) === Kl.LowerX ? (this.entityExcess++, this.state = jl.InHexEntity) : (this.state = jl.InNumericEntity, this.stateInNumericEntity(e9));
  }
  emitNumericEntity(e9) {
    const t3 = this.index - this.entityExcess - 1;
    t3 + 2 + Number(this.state === jl.InHexEntity) !== this.index && (t3 > this.sectionStart && this.emitPartial(this.sectionStart, t3), this.sectionStart = this.index + Number(e9), this.emitCodePoint(ko(this.entityResult))), this.state = this.baseState;
  }
  stateInNumericEntity(e9) {
    e9 === Kl.Semi ? this.emitNumericEntity(true) : $l(e9) ? (this.entityResult = 10 * this.entityResult + (e9 - Kl.Zero), this.entityExcess++) : (this.allowLegacyEntity() ? this.emitNumericEntity(false) : this.state = this.baseState, this.index--);
  }
  stateInHexEntity(e9) {
    e9 === Kl.Semi ? this.emitNumericEntity(true) : $l(e9) ? (this.entityResult = 16 * this.entityResult + (e9 - Kl.Zero), this.entityExcess++) : !(function(e10) {
      return e10 >= Kl.UpperA && e10 <= Kl.UpperF || e10 >= Kl.LowerA && e10 <= Kl.LowerF;
    })(e9) ? (this.allowLegacyEntity() ? this.emitNumericEntity(false) : this.state = this.baseState, this.index--) : (this.entityResult = 16 * this.entityResult + ((32 | e9) - Kl.LowerA + 10), this.entityExcess++);
  }
  allowLegacyEntity() {
    return !this.xmlMode && (this.baseState === jl.Text || this.baseState === jl.InSpecialTag);
  }
  cleanup() {
    this.running && this.sectionStart !== this.index && (this.state === jl.Text || this.state === jl.InSpecialTag && 0 === this.sequenceIndex ? (this.cbs.ontext(this.sectionStart, this.index), this.sectionStart = this.index) : this.state !== jl.InAttributeValueDq && this.state !== jl.InAttributeValueSq && this.state !== jl.InAttributeValueNq || (this.cbs.onattribdata(this.sectionStart, this.index), this.sectionStart = this.index));
  }
  shouldContinue() {
    return this.index < this.buffer.length + this.offset && this.running;
  }
  parse() {
    for (; this.shouldContinue(); ) {
      const e9 = this.buffer.charCodeAt(this.index - this.offset);
      this.state === jl.Text ? this.stateText(e9) : this.state === jl.SpecialStartSequence ? this.stateSpecialStartSequence(e9) : this.state === jl.InSpecialTag ? this.stateInSpecialTag(e9) : this.state === jl.CDATASequence ? this.stateCDATASequence(e9) : this.state === jl.InAttributeValueDq ? this.stateInAttributeValueDoubleQuotes(e9) : this.state === jl.InAttributeName ? this.stateInAttributeName(e9) : this.state === jl.InCommentLike ? this.stateInCommentLike(e9) : this.state === jl.InSpecialComment ? this.stateInSpecialComment(e9) : this.state === jl.BeforeAttributeName ? this.stateBeforeAttributeName(e9) : this.state === jl.InTagName ? this.stateInTagName(e9) : this.state === jl.InClosingTagName ? this.stateInClosingTagName(e9) : this.state === jl.BeforeTagName ? this.stateBeforeTagName(e9) : this.state === jl.AfterAttributeName ? this.stateAfterAttributeName(e9) : this.state === jl.InAttributeValueSq ? this.stateInAttributeValueSingleQuotes(e9) : this.state === jl.BeforeAttributeValue ? this.stateBeforeAttributeValue(e9) : this.state === jl.BeforeClosingTagName ? this.stateBeforeClosingTagName(e9) : this.state === jl.AfterClosingTagName ? this.stateAfterClosingTagName(e9) : this.state === jl.BeforeSpecialS ? this.stateBeforeSpecialS(e9) : this.state === jl.InAttributeValueNq ? this.stateInAttributeValueNoQuotes(e9) : this.state === jl.InSelfClosingTag ? this.stateInSelfClosingTag(e9) : this.state === jl.InDeclaration ? this.stateInDeclaration(e9) : this.state === jl.BeforeDeclaration ? this.stateBeforeDeclaration(e9) : this.state === jl.BeforeComment ? this.stateBeforeComment(e9) : this.state === jl.InProcessingInstruction ? this.stateInProcessingInstruction(e9) : this.state === jl.InNamedEntity ? this.stateInNamedEntity(e9) : this.state === jl.BeforeEntity ? this.stateBeforeEntity(e9) : this.state === jl.InHexEntity ? this.stateInHexEntity(e9) : this.state === jl.InNumericEntity ? this.stateInNumericEntity(e9) : this.stateBeforeNumericEntity(e9), this.index++;
    }
    this.cleanup();
  }
  finish() {
    this.state === jl.InNamedEntity && this.emitNamedEntity(), this.sectionStart < this.index && this.handleTrailingData(), this.cbs.onend();
  }
  handleTrailingData() {
    const e9 = this.buffer.length + this.offset;
    this.state === jl.InCommentLike ? this.currentSequence === zl.CdataEnd ? this.cbs.oncdata(this.sectionStart, e9, 0) : this.cbs.oncomment(this.sectionStart, e9, 0) : this.state === jl.InNumericEntity && this.allowLegacyEntity() || this.state === jl.InHexEntity && this.allowLegacyEntity() ? this.emitNumericEntity(false) : this.state === jl.InTagName || this.state === jl.BeforeAttributeName || this.state === jl.BeforeAttributeValue || this.state === jl.AfterAttributeName || this.state === jl.InAttributeName || this.state === jl.InAttributeValueSq || this.state === jl.InAttributeValueDq || this.state === jl.InAttributeValueNq || this.state === jl.InClosingTagName || this.cbs.ontext(this.sectionStart, e9);
  }
  emitPartial(e9, t3) {
    this.baseState !== jl.Text && this.baseState !== jl.InSpecialTag ? this.cbs.onattribdata(e9, t3) : this.cbs.ontext(e9, t3);
  }
  emitCodePoint(e9) {
    this.baseState !== jl.Text && this.baseState !== jl.InSpecialTag ? this.cbs.onattribentity(e9) : this.cbs.ontextentity(e9);
  }
};
var Zl = /* @__PURE__ */ new Set(["input", "option", "optgroup", "select", "button", "datalist", "textarea"]);
var eh = /* @__PURE__ */ new Set(["p"]);
var th = /* @__PURE__ */ new Set(["thead", "tbody"]);
var nh = /* @__PURE__ */ new Set(["dd", "dt"]);
var rh = /* @__PURE__ */ new Set(["rt", "rp"]);
var ih = /* @__PURE__ */ new Map([["tr", /* @__PURE__ */ new Set(["tr", "th", "td"])], ["th", /* @__PURE__ */ new Set(["th"])], ["td", /* @__PURE__ */ new Set(["thead", "th", "td"])], ["body", /* @__PURE__ */ new Set(["head", "link", "script"])], ["li", /* @__PURE__ */ new Set(["li"])], ["p", eh], ["h1", eh], ["h2", eh], ["h3", eh], ["h4", eh], ["h5", eh], ["h6", eh], ["select", Zl], ["input", Zl], ["output", Zl], ["button", Zl], ["datalist", Zl], ["textarea", Zl], ["option", /* @__PURE__ */ new Set(["option"])], ["optgroup", /* @__PURE__ */ new Set(["optgroup", "option"])], ["dd", nh], ["dt", nh], ["address", eh], ["article", eh], ["aside", eh], ["blockquote", eh], ["details", eh], ["div", eh], ["dl", eh], ["fieldset", eh], ["figcaption", eh], ["figure", eh], ["footer", eh], ["form", eh], ["header", eh], ["hr", eh], ["main", eh], ["nav", eh], ["ol", eh], ["pre", eh], ["section", eh], ["table", eh], ["ul", eh], ["rt", rh], ["rp", rh], ["tbody", th], ["tfoot", th]]);
var sh = /* @__PURE__ */ new Set(["area", "base", "basefont", "br", "col", "command", "embed", "frame", "hr", "img", "input", "isindex", "keygen", "link", "meta", "param", "source", "track", "wbr"]);
var ah = /* @__PURE__ */ new Set(["math", "svg"]);
var oh = /* @__PURE__ */ new Set(["mi", "mo", "mn", "ms", "mtext", "annotation-xml", "foreignobject", "desc", "title"]);
var ch = /\s|\//;
var lh = class {
  constructor(e9, t3 = {}) {
    var n2, r2, i2, s2, a2;
    this.options = t3, this.startIndex = 0, this.endIndex = 0, this.openTagStart = 0, this.tagname = "", this.attribname = "", this.attribvalue = "", this.attribs = null, this.stack = [], this.foreignContext = [], this.buffers = [], this.bufferOffset = 0, this.writeIndex = 0, this.ended = false, this.cbs = null != e9 ? e9 : {}, this.lowerCaseTagNames = null !== (n2 = t3.lowerCaseTags) && void 0 !== n2 ? n2 : !t3.xmlMode, this.lowerCaseAttributeNames = null !== (r2 = t3.lowerCaseAttributeNames) && void 0 !== r2 ? r2 : !t3.xmlMode, this.tokenizer = new (null !== (i2 = t3.Tokenizer) && void 0 !== i2 ? i2 : Jl)(this.options, this), null === (a2 = (s2 = this.cbs).onparserinit) || void 0 === a2 || a2.call(s2, this);
  }
  ontext(e9, t3) {
    var n2, r2;
    const i2 = this.getSlice(e9, t3);
    this.endIndex = t3 - 1, null === (r2 = (n2 = this.cbs).ontext) || void 0 === r2 || r2.call(n2, i2), this.startIndex = t3;
  }
  ontextentity(e9) {
    var t3, n2;
    const r2 = this.tokenizer.getSectionStart();
    this.endIndex = r2 - 1, null === (n2 = (t3 = this.cbs).ontext) || void 0 === n2 || n2.call(t3, Lo(e9)), this.startIndex = r2;
  }
  isVoidElement(e9) {
    return !this.options.xmlMode && sh.has(e9);
  }
  onopentagname(e9, t3) {
    this.endIndex = t3;
    let n2 = this.getSlice(e9, t3);
    this.lowerCaseTagNames && (n2 = n2.toLowerCase()), this.emitOpenTag(n2);
  }
  emitOpenTag(e9) {
    var t3, n2, r2, i2;
    this.openTagStart = this.startIndex, this.tagname = e9;
    const s2 = !this.options.xmlMode && ih.get(e9);
    if (s2) for (; this.stack.length > 0 && s2.has(this.stack[this.stack.length - 1]); ) {
      const e10 = this.stack.pop();
      null === (n2 = (t3 = this.cbs).onclosetag) || void 0 === n2 || n2.call(t3, e10, true);
    }
    this.isVoidElement(e9) || (this.stack.push(e9), ah.has(e9) ? this.foreignContext.push(true) : oh.has(e9) && this.foreignContext.push(false)), null === (i2 = (r2 = this.cbs).onopentagname) || void 0 === i2 || i2.call(r2, e9), this.cbs.onopentag && (this.attribs = {});
  }
  endOpenTag(e9) {
    var t3, n2;
    this.startIndex = this.openTagStart, this.attribs && (null === (n2 = (t3 = this.cbs).onopentag) || void 0 === n2 || n2.call(t3, this.tagname, this.attribs, e9), this.attribs = null), this.cbs.onclosetag && this.isVoidElement(this.tagname) && this.cbs.onclosetag(this.tagname, true), this.tagname = "";
  }
  onopentagend(e9) {
    this.endIndex = e9, this.endOpenTag(false), this.startIndex = e9 + 1;
  }
  onclosetag(e9, t3) {
    var n2, r2, i2, s2, a2, o2;
    this.endIndex = t3;
    let c2 = this.getSlice(e9, t3);
    if (this.lowerCaseTagNames && (c2 = c2.toLowerCase()), (ah.has(c2) || oh.has(c2)) && this.foreignContext.pop(), this.isVoidElement(c2)) this.options.xmlMode || "br" !== c2 || (null === (r2 = (n2 = this.cbs).onopentagname) || void 0 === r2 || r2.call(n2, "br"), null === (s2 = (i2 = this.cbs).onopentag) || void 0 === s2 || s2.call(i2, "br", {}, true), null === (o2 = (a2 = this.cbs).onclosetag) || void 0 === o2 || o2.call(a2, "br", false));
    else {
      const e10 = this.stack.lastIndexOf(c2);
      if (-1 !== e10) if (this.cbs.onclosetag) {
        let t4 = this.stack.length - e10;
        for (; t4--; ) this.cbs.onclosetag(this.stack.pop(), 0 !== t4);
      } else this.stack.length = e10;
      else this.options.xmlMode || "p" !== c2 || (this.emitOpenTag("p"), this.closeCurrentTag(true));
    }
    this.startIndex = t3 + 1;
  }
  onselfclosingtag(e9) {
    this.endIndex = e9, this.options.xmlMode || this.options.recognizeSelfClosing || this.foreignContext[this.foreignContext.length - 1] ? (this.closeCurrentTag(false), this.startIndex = e9 + 1) : this.onopentagend(e9);
  }
  closeCurrentTag(e9) {
    var t3, n2;
    const r2 = this.tagname;
    this.endOpenTag(e9), this.stack[this.stack.length - 1] === r2 && (null === (n2 = (t3 = this.cbs).onclosetag) || void 0 === n2 || n2.call(t3, r2, !e9), this.stack.pop());
  }
  onattribname(e9, t3) {
    this.startIndex = e9;
    const n2 = this.getSlice(e9, t3);
    this.attribname = this.lowerCaseAttributeNames ? n2.toLowerCase() : n2;
  }
  onattribdata(e9, t3) {
    this.attribvalue += this.getSlice(e9, t3);
  }
  onattribentity(e9) {
    this.attribvalue += Lo(e9);
  }
  onattribend(e9, t3) {
    var n2, r2;
    this.endIndex = t3, null === (r2 = (n2 = this.cbs).onattribute) || void 0 === r2 || r2.call(n2, this.attribname, this.attribvalue, e9 === Vl.Double ? '"' : e9 === Vl.Single ? "'" : e9 === Vl.NoValue ? void 0 : null), this.attribs && !Object.prototype.hasOwnProperty.call(this.attribs, this.attribname) && (this.attribs[this.attribname] = this.attribvalue), this.attribvalue = "";
  }
  getInstructionName(e9) {
    const t3 = e9.search(ch);
    let n2 = t3 < 0 ? e9 : e9.substr(0, t3);
    return this.lowerCaseTagNames && (n2 = n2.toLowerCase()), n2;
  }
  ondeclaration(e9, t3) {
    this.endIndex = t3;
    const n2 = this.getSlice(e9, t3);
    if (this.cbs.onprocessinginstruction) {
      const e10 = this.getInstructionName(n2);
      this.cbs.onprocessinginstruction(`!${e10}`, `!${n2}`);
    }
    this.startIndex = t3 + 1;
  }
  onprocessinginstruction(e9, t3) {
    this.endIndex = t3;
    const n2 = this.getSlice(e9, t3);
    if (this.cbs.onprocessinginstruction) {
      const e10 = this.getInstructionName(n2);
      this.cbs.onprocessinginstruction(`?${e10}`, `?${n2}`);
    }
    this.startIndex = t3 + 1;
  }
  oncomment(e9, t3, n2) {
    var r2, i2, s2, a2;
    this.endIndex = t3, null === (i2 = (r2 = this.cbs).oncomment) || void 0 === i2 || i2.call(r2, this.getSlice(e9, t3 - n2)), null === (a2 = (s2 = this.cbs).oncommentend) || void 0 === a2 || a2.call(s2), this.startIndex = t3 + 1;
  }
  oncdata(e9, t3, n2) {
    var r2, i2, s2, a2, o2, c2, l2, h2, u2, p3;
    this.endIndex = t3;
    const f2 = this.getSlice(e9, t3 - n2);
    this.options.xmlMode || this.options.recognizeCDATA ? (null === (i2 = (r2 = this.cbs).oncdatastart) || void 0 === i2 || i2.call(r2), null === (a2 = (s2 = this.cbs).ontext) || void 0 === a2 || a2.call(s2, f2), null === (c2 = (o2 = this.cbs).oncdataend) || void 0 === c2 || c2.call(o2)) : (null === (h2 = (l2 = this.cbs).oncomment) || void 0 === h2 || h2.call(l2, `[CDATA[${f2}]]`), null === (p3 = (u2 = this.cbs).oncommentend) || void 0 === p3 || p3.call(u2)), this.startIndex = t3 + 1;
  }
  onend() {
    var e9, t3;
    if (this.cbs.onclosetag) {
      this.endIndex = this.startIndex;
      for (let e10 = this.stack.length; e10 > 0; this.cbs.onclosetag(this.stack[--e10], true)) ;
    }
    null === (t3 = (e9 = this.cbs).onend) || void 0 === t3 || t3.call(e9);
  }
  reset() {
    var e9, t3, n2, r2;
    null === (t3 = (e9 = this.cbs).onreset) || void 0 === t3 || t3.call(e9), this.tokenizer.reset(), this.tagname = "", this.attribname = "", this.attribs = null, this.stack.length = 0, this.startIndex = 0, this.endIndex = 0, null === (r2 = (n2 = this.cbs).onparserinit) || void 0 === r2 || r2.call(n2, this), this.buffers.length = 0, this.bufferOffset = 0, this.writeIndex = 0, this.ended = false;
  }
  parseComplete(e9) {
    this.reset(), this.end(e9);
  }
  getSlice(e9, t3) {
    for (; e9 - this.bufferOffset >= this.buffers[0].length; ) this.shiftBuffer();
    let n2 = this.buffers[0].slice(e9 - this.bufferOffset, t3 - this.bufferOffset);
    for (; t3 - this.bufferOffset > this.buffers[0].length; ) this.shiftBuffer(), n2 += this.buffers[0].slice(0, t3 - this.bufferOffset);
    return n2;
  }
  shiftBuffer() {
    this.bufferOffset += this.buffers[0].length, this.writeIndex--, this.buffers.shift();
  }
  write(e9) {
    var t3, n2;
    this.ended ? null === (n2 = (t3 = this.cbs).onerror) || void 0 === n2 || n2.call(t3, new Error(".write() after done!")) : (this.buffers.push(e9), this.tokenizer.running && (this.tokenizer.write(e9), this.writeIndex++));
  }
  end(e9) {
    var t3, n2;
    this.ended ? null === (n2 = (t3 = this.cbs).onerror) || void 0 === n2 || n2.call(t3, Error(".end() after done!")) : (e9 && this.write(e9), this.ended = true, this.tokenizer.end());
  }
  pause() {
    this.tokenizer.pause();
  }
  resume() {
    for (this.tokenizer.resume(); this.tokenizer.running && this.writeIndex < this.buffers.length; ) this.tokenizer.write(this.buffers[this.writeIndex++]);
    this.ended && this.tokenizer.end();
  }
  parseChunk(e9) {
    this.write(e9);
  }
  done(e9) {
    this.end(e9);
  }
};
var hh = /* @__PURE__ */ (function(e9) {
  return function(t3, n2, r2, i2) {
    if ("undefined" != typeof Buffer && Buffer.isBuffer(t3) && (t3 = t3.toString()), "string" == typeof t3) return e9(t3, n2, r2, i2);
    var s2 = t3;
    if (!Array.isArray(s2) && L(s2)) return s2;
    var a2 = new N([]);
    return Ba(s2, a2), a2;
  };
})((function(e9, t3, n2, r2) {
  return t3.xmlMode || t3._useHtmlParser2 ? (function(e10, t4) {
    const n3 = new M(void 0, t4);
    return new lh(n3, t4).end(e10), n3.root;
  })(e9, t3) : ql(e9, t3, n2, r2);
}));
var uh = /* @__PURE__ */ (function(e9, t3) {
  return function r2(s2, a2, o2) {
    if (void 0 === o2 && (o2 = true), null == s2) throw new Error("cheerio.load() expects a string");
    var c2 = no(no({}, n), i(a2)), l2 = e9(s2, c2, o2, null), h2 = (function(n2) {
      function r3() {
        return null !== n2 && n2.apply(this, arguments) || this;
      }
      return to(r3, n2), r3.prototype._make = function(e10, t4) {
        var n3 = u2(e10, t4);
        return n3.prevObject = this, n3;
      }, r3.prototype._parse = function(t4, n3, r4, i2) {
        return e9(t4, n3, r4, i2);
      }, r3.prototype._render = function(e10) {
        return t3(e10, this.options);
      }, r3;
    })(Za);
    function u2(t4, n2, r3, s3) {
      if (void 0 === r3 && (r3 = l2), t4 && wi(t4)) return t4;
      var a3 = no(no({}, c2), i(s3)), o3 = "string" == typeof r3 ? [e9(r3, a3, false, null)] : "length" in r3 ? r3 : [r3], u3 = wi(o3) ? o3 : new h2(o3, null, a3);
      if (u3._root = u3, !t4) return new h2(void 0, u3, a3);
      var p3, f2 = "string" == typeof t4 && Ui(t4) ? e9(t4, a3, false, null).children : (p3 = t4).name || "root" === p3.type || "text" === p3.type || "comment" === p3.type ? [t4] : Array.isArray(t4) ? t4 : void 0, d3 = new h2(f2, u3, a3);
      if (f2) return d3;
      if ("string" != typeof t4) throw new Error("Unexpected type of selector");
      var E2 = t4, m2 = n2 ? "string" == typeof n2 ? Ui(n2) ? new h2([e9(n2, a3, false, null)], u3, a3) : (E2 = "".concat(n2, " ").concat(E2), u3) : wi(n2) ? n2 : new h2(Array.isArray(n2) ? n2 : [n2], u3, a3) : u3;
      return m2 ? m2.find(E2) : d3;
    }
    return Object.assign(u2, xi, { load: r2, _root: l2, _options: c2, fn: h2.prototype, prototype: h2.prototype }), u2;
  };
})(hh, (function(e9, t3) {
  return t3.xmlMode || t3._useHtmlParser2 ? V(e9, t3) : (function(e10) {
    for (var t4, n2 = ("length" in e10) ? e10 : [e10], r2 = 0; r2 < n2.length; r2 += 1) L(s2 = n2[r2]) && (t4 = Array.prototype.splice).call.apply(t4, Yl([n2, r2, 1], s2.children, false));
    var i2 = "";
    for (r2 = 0; r2 < n2.length; r2 += 1) {
      var s2;
      i2 += Bl(s2 = n2[r2], Wl);
    }
    return i2;
  })(e9);
}));
var Eh = uh([]);

// lib/drpy2.min.js
var import_crypto_js = __toESM(require_crypto_js(), 1);

// lib/pako.min.js
var import_node_zlib = __toESM(require("node:zlib"), 1);
var fromB64 = (s2) => Buffer.from(String(s2), "base64");
var pako2 = {
  gzip: (s2, o2 = { to: "string" }) => {
    const r2 = import_node_zlib.default.gzipSync(Buffer.from(String(s2), "utf8"));
    return o2.to === "string" ? r2.toString("base64") : r2;
  },
  ungzip: (s2, o2 = { to: "string" }) => {
    const r2 = import_node_zlib.default.gunzipSync(typeof s2 === "string" ? fromB64(s2) : Buffer.from(s2));
    return o2.to === "string" ? r2.toString("utf8") : r2;
  },
  deflate: (s2, o2 = { to: "string" }) => {
    const r2 = import_node_zlib.default.deflateRawSync(Buffer.from(String(s2), "utf8"));
    return o2.to === "string" ? r2.toString("base64") : r2;
  },
  inflate: (s2, o2 = { to: "string" }) => {
    const r2 = import_node_zlib.default.inflateRawSync(typeof s2 === "string" ? fromB64(s2) : Buffer.from(s2));
    return o2.to === "string" ? r2.toString("utf8") : r2;
  },
  inflateRaw: (s2, o2 = { to: "string" }) => {
    const r2 = import_node_zlib.default.inflateRawSync(typeof s2 === "string" ? fromB64(s2) : Buffer.from(s2));
    return o2.to === "string" ? r2.toString("utf8") : r2;
  }
};
globalThis.pako = pako2;
globalThis.Pako = pako2;

// lib/模板.js
if (typeof Object.assign != "function") {
  Object.assign = function() {
    var target = arguments[0];
    for (var i2 = 1; i2 < arguments.length; i2++) {
      var source = arguments[i2];
      for (var key2 in source) {
        if (Object.prototype.hasOwnProperty.call(source, key2)) {
          target[key2] = source[key2];
        }
      }
    }
    return target;
  };
}
function getMubans() {
  var mubanDict2 = {
    // 模板字典
    mxpro: {
      title: "",
      host: "",
      // homeUrl:'/',
      url: "/vodshow/fyclass--------fypage---.html",
      searchUrl: "/vodsearch/**----------fypage---.html",
      searchable: 2,
      //是否启用全局搜索,
      quickSearch: 0,
      //是否启用快速搜索,
      filterable: 0,
      //是否启用分类筛选,
      headers: {
        //网站的请求头,完整支持所有的,常带ua和cookies
        "User-Agent": "MOBILE_UA"
        // "Cookie": "searchneed=ok"
      },
      class_parse: ".navbar-items li:gt(2):lt(8);a&&Text;a&&href;/(\\d+).html",
      play_parse: true,
      lazy: "",
      limit: 6,
      \u63A8\u8350: ".tab-list.active;a.module-poster-item.module-item;.module-poster-item-title&&Text;.lazyload&&data-original;.module-item-note&&Text;a&&href",
      double: true,
      // 推荐内容是否双层定位
      \u4E00\u7EA7: "body a.module-poster-item.module-item;a&&title;.lazyload&&data-original;.module-item-note&&Text;a&&href",
      \u4E8C\u7EA7: {
        "title": "h1&&Text;.module-info-tag&&Text",
        "img": ".lazyload&&data-original",
        "desc": ".module-info-item:eq(1)&&Text;.module-info-item:eq(2)&&Text;.module-info-item:eq(3)&&Text",
        "content": ".module-info-introduction&&Text",
        "tabs": ".module-tab-item",
        "lists": ".module-play-list:eq(#id) a"
      },
      \u641C\u7D22: "body .module-item;.module-card-item-title&&Text;.lazyload&&data-original;.module-item-note&&Text;a&&href;.module-info-item-content&&Text"
    },
    mxone5: {
      title: "",
      host: "",
      url: "/show/fyclass--------fypage---.html",
      searchUrl: "/search/**----------fypage---.html",
      searchable: 2,
      //是否启用全局搜索,
      quickSearch: 0,
      //是否启用快速搜索,
      filterable: 0,
      //是否启用分类筛选,
      class_parse: ".nav-menu-items&&li;a&&Text;a&&href;.*/(.*?).html",
      play_parse: true,
      lazy: "",
      limit: 6,
      \u63A8\u8350: ".module-list;.module-items&&.module-item;a&&title;img&&data-src;.module-item-text&&Text;a&&href",
      double: true,
      // 推荐内容是否双层定位
      \u4E00\u7EA7: ".module-items .module-item;a&&title;img&&data-src;.module-item-text&&Text;a&&href",
      \u4E8C\u7EA7: {
        "title": "h1&&Text;.tag-link&&Text",
        "img": ".module-item-pic&&img&&data-src",
        "desc": ".video-info-items:eq(0)&&Text;.video-info-items:eq(1)&&Text;.video-info-items:eq(2)&&Text;.video-info-items:eq(3)&&Text",
        "content": ".vod_content&&Text",
        "tabs": ".module-tab-item",
        "lists": ".module-player-list:eq(#id)&&.scroll-content&&a"
      },
      \u641C\u7D22: ".module-items .module-search-item;a&&title;img&&data-src;.video-serial&&Text;a&&href"
    },
    \u9996\u56FE: {
      title: "",
      host: "",
      url: "/vodshow/fyclass--------fypage---/",
      searchUrl: "/vodsearch/**----------fypage---.html",
      searchable: 2,
      //是否启用全局搜索,
      quickSearch: 0,
      //是否启用快速搜索,
      filterable: 0,
      //是否启用分类筛选,
      headers: {
        //网站的请求头,完整支持所有的,常带ua和cookies
        "User-Agent": "MOBILE_UA"
        // "Cookie": "searchneed=ok"
      },
      class_parse: ".myui-header__menu li.hidden-sm:gt(0):lt(5);a&&Text;a&&href;/(\\d+).html",
      play_parse: true,
      lazy: "",
      limit: 6,
      \u63A8\u8350: "ul.myui-vodlist.clearfix;li;a&&title;a&&data-original;.pic-text&&Text;a&&href",
      double: true,
      // 推荐内容是否双层定位
      \u4E00\u7EA7: ".myui-vodlist li;a&&title;a&&data-original;.pic-text&&Text;a&&href",
      \u4E8C\u7EA7: {
        "title": ".myui-content__detail .title&&Text;.myui-content__detail p:eq(-2)&&Text",
        "img": ".myui-content__thumb .lazyload&&data-original",
        "desc": ".myui-content__detail p:eq(0)&&Text;.myui-content__detail p:eq(1)&&Text;.myui-content__detail p:eq(2)&&Text",
        "content": ".content&&Text",
        "tabs": ".nav-tabs:eq(0) li",
        "lists": ".myui-content__list:eq(#id) li"
      },
      \u641C\u7D22: "#searchList li;a&&title;.lazyload&&data-original;.text-muted&&Text;a&&href;.text-muted:eq(-1)&&Text"
    },
    \u9996\u56FE2: {
      title: "",
      host: "",
      url: "/list/fyclass-fypage.html",
      searchUrl: "/vodsearch/**----------fypage---.html",
      searchable: 2,
      //是否启用全局搜索,
      quickSearch: 0,
      //是否启用快速搜索,
      filterable: 0,
      //是否启用分类筛选,
      headers: {
        "User-Agent": "UC_UA"
        // "Cookie": ""
      },
      // class_parse:'.stui-header__menu li:gt(0):lt(7);a&&Text;a&&href;/(\\d+).html',
      class_parse: ".stui-header__menu li:gt(0):lt(7);a&&Text;a&&href;.*/(.*?).html",
      play_parse: true,
      lazy: "",
      limit: 6,
      \u63A8\u8350: "ul.stui-vodlist.clearfix;li;a&&title;.lazyload&&data-original;.pic-text&&Text;a&&href",
      double: true,
      // 推荐内容是否双层定位
      \u4E00\u7EA7: ".stui-vodlist li;a&&title;a&&data-original;.pic-text&&Text;a&&href",
      \u4E8C\u7EA7: {
        "title": ".stui-content__detail .title&&Text;.stui-content__detail p:eq(-2)&&Text",
        "img": ".stui-content__thumb .lazyload&&data-original",
        "desc": ".stui-content__detail p:eq(0)&&Text;.stui-content__detail p:eq(1)&&Text;.stui-content__detail p:eq(2)&&Text",
        "content": ".detail&&Text",
        "tabs": ".stui-vodlist__head h3",
        "lists": ".stui-content__playlist:eq(#id) li"
      },
      \u641C\u7D22: "ul.stui-vodlist__media:eq(0) li,ul.stui-vodlist:eq(0) li,#searchList li;a&&title;.lazyload&&data-original;.text-muted&&Text;a&&href;.text-muted:eq(-1)&&Text",
      \u641C\u7D221: "ul.stui-vodlist&&li;a&&title;.lazyload&&data-original;.text-muted&&Text;a&&href;.text-muted:eq(-1)&&Text",
      \u641C\u7D222: "ul.stui-vodlist__media&&li;a&&title;.lazyload&&data-original;.text-muted&&Text;a&&href;.text-muted:eq(-1)&&Text"
    },
    \u9ED8\u8BA4: {
      title: "",
      host: "",
      url: "/vodshow/fyclass--------fypage---.html",
      searchUrl: "/vodsearch/-------------.html?wd=**",
      searchable: 2,
      //是否启用全局搜索,
      quickSearch: 0,
      //是否启用快速搜索,
      filterable: 0,
      //是否启用分类筛选,
      headers: {
        "User-Agent": "MOBILE_UA"
      },
      play_parse: true,
      lazy: "",
      limit: 6,
      double: true
      // 推荐内容是否双层定位
    },
    vfed: {
      title: "",
      host: "",
      url: "/index.php/vod/show/id/fyclass/page/fypage.html",
      searchUrl: "/index.php/vod/search/page/fypage/wd/**.html",
      searchable: 2,
      //是否启用全局搜索,
      quickSearch: 0,
      //是否启用快速搜索,
      filterable: 0,
      //是否启用分类筛选,
      headers: {
        "User-Agent": "UC_UA"
      },
      // class_parse:'.fed-pops-navbar&&ul.fed-part-rows&&a.fed-part-eone:gt(0):lt(5);a&&Text;a&&href;.*/(.*?).html',
      class_parse: ".fed-pops-navbar&&ul.fed-part-rows&&a;a&&Text;a&&href;.*/(.*?).html",
      play_parse: true,
      lazy: "",
      limit: 6,
      \u63A8\u8350: "ul.fed-list-info.fed-part-rows;li;a.fed-list-title&&Text;a&&data-original;.fed-list-remarks&&Text;a&&href",
      double: true,
      // 推荐内容是否双层定位
      \u4E00\u7EA7: ".fed-list-info&&li;a.fed-list-title&&Text;a&&data-original;.fed-list-remarks&&Text;a&&href",
      \u4E8C\u7EA7: {
        "title": "h1.fed-part-eone&&Text;.fed-deta-content&&.fed-part-rows&&li&&Text",
        "img": ".fed-list-info&&a&&data-original",
        "desc": ".fed-deta-content&&.fed-part-rows&&li:eq(1)&&Text;.fed-deta-content&&.fed-part-rows&&li:eq(2)&&Text;.fed-deta-content&&.fed-part-rows&&li:eq(3)&&Text",
        "content": ".fed-part-esan&&Text",
        "tabs": ".fed-drop-boxs&&.fed-part-rows&&li",
        "lists": ".fed-play-item:eq(#id)&&ul:eq(1)&&li"
      },
      \u641C\u7D22: ".fed-deta-info;h1&&Text;.lazyload&&data-original;.fed-list-remarks&&Text;a&&href;.fed-deta-content&&Text"
    },
    \u6D77\u87BA3: {
      title: "",
      host: "",
      searchUrl: "/v_search/**----------fypage---.html",
      url: "/vod_____show/fyclass--------fypage---.html",
      headers: {
        "User-Agent": "MOBILE_UA"
      },
      timeout: 5e3,
      class_parse: "body&&.hl-nav li:gt(0);a&&Text;a&&href;.*/(.*?).html",
      cate_exclude: "\u660E\u661F|\u4E13\u9898|\u6700\u65B0|\u6392\u884C",
      limit: 40,
      play_parse: true,
      lazy: "",
      \u63A8\u8350: ".hl-vod-list;li;a&&title;a&&data-original;.remarks&&Text;a&&href",
      double: true,
      \u4E00\u7EA7: ".hl-vod-list&&.hl-list-item;a&&title;a&&data-original;.remarks&&Text;a&&href",
      \u4E8C\u7EA7: {
        "title": ".hl-infos-title&&Text;.hl-text-conch&&Text",
        "img": ".hl-lazy&&data-original",
        "desc": ".hl-infos-content&&.hl-text-conch&&Text",
        "content": ".hl-content-text&&Text",
        "tabs": ".hl-tabs&&a",
        "lists": ".hl-plays-list:eq(#id)&&li"
      },
      \u641C\u7D22: ".hl-list-item;a&&title;a&&data-original;.remarks&&Text;a&&href",
      searchable: 2,
      //是否启用全局搜索,
      quickSearch: 0,
      //是否启用快速搜索,
      filterable: 0
      //是否启用分类筛选,
    },
    \u6D77\u87BA2: {
      title: "",
      host: "",
      searchUrl: "/index.php/vod/search/page/fypage/wd/**/",
      url: "/index.php/vod/show/id/fyclass/page/fypage/",
      headers: {
        "User-Agent": "MOBILE_UA"
      },
      timeout: 5e3,
      class_parse: "#nav-bar li;a&&Text;a&&href;id/(.*?)/",
      limit: 40,
      play_parse: true,
      lazy: "",
      \u63A8\u8350: ".list-a.size;li;a&&title;.lazy&&data-original;.bt&&Text;a&&href",
      double: true,
      \u4E00\u7EA7: ".list-a&&li;a&&title;.lazy&&data-original;.list-remarks&&Text;a&&href",
      \u4E8C\u7EA7: {
        "title": "h2&&Text;.deployment&&Text",
        "img": ".lazy&&data-original",
        "desc": ".deployment&&Text",
        "content": ".ec-show&&Text",
        "tabs": "#tag&&a",
        "lists": ".play_list_box:eq(#id)&&li"
      },
      \u641C\u7D22: ".search-list;a&&title;.lazy&&data-original;.deployment&&Text;a&&href",
      searchable: 2,
      //是否启用全局搜索,
      quickSearch: 0,
      //是否启用快速搜索,
      filterable: 0
      //是否启用分类筛选,
    },
    \u77ED\u89C6: {
      title: "",
      host: "",
      // homeUrl:'/',
      url: "/channel/fyclass-fypage.html",
      searchUrl: "/search.html?wd=**",
      searchable: 2,
      //是否启用全局搜索,
      quickSearch: 0,
      //是否启用快速搜索,
      filterable: 0,
      //是否启用分类筛选,
      headers: {
        //网站的请求头,完整支持所有的,常带ua和cookies
        "User-Agent": "MOBILE_UA"
        // "Cookie": "searchneed=ok"
      },
      class_parse: ".menu_bottom ul li;a&&Text;a&&href;.*/(.*?).html",
      cate_exclude: "\u89E3\u6790|\u52A8\u6001",
      play_parse: true,
      lazy: "",
      limit: 6,
      \u63A8\u8350: ".indexShowBox;ul&&li;a&&title;img&&data-src;.s1&&Text;a&&href",
      double: true,
      // 推荐内容是否双层定位
      \u4E00\u7EA7: ".pic-list&&li;a&&title;img&&data-src;.s1&&Text;a&&href",
      \u4E8C\u7EA7: {
        "title": "h1&&Text;.content-rt&&p:eq(0)&&Text",
        "img": ".img&&img&&data-src",
        "desc": ".content-rt&&p:eq(1)&&Text;.content-rt&&p:eq(2)&&Text;.content-rt&&p:eq(3)&&Text;.content-rt&&p:eq(4)&&Text;.content-rt&&p:eq(5)&&Text",
        "content": ".zkjj_a&&Text",
        "tabs": ".py-tabs&&option",
        "lists": ".player:eq(#id) li"
      },
      \u641C\u7D22: ".sr_lists&&ul&&li;h3&&Text;img&&data-src;.int&&p:eq(0)&&Text;a&&href"
    },
    \u77ED\u89C62: {
      title: "",
      host: "",
      class_name: "\u7535\u5F71&\u7535\u89C6\u5267&\u7EFC\u827A&\u52A8\u6F2B",
      class_url: "1&2&3&4",
      searchUrl: "/index.php/ajax/suggest?mid=1&wd=**&limit=50",
      searchable: 2,
      quickSearch: 0,
      headers: { "User-Agent": "MOBILE_UA" },
      url: "/index.php/api/vod#type=fyclass&page=fypage",
      filterable: 0,
      //是否启用分类筛选,
      filter_url: "",
      filter: {},
      filter_def: {},
      detailUrl: "/index.php/vod/detail/id/fyid.html",
      play_parse: true,
      lazy: "",
      limit: 6,
      \u63A8\u8350: ".list-vod.flex .public-list-box;a&&title;.lazy&&data-original;.public-list-prb&&Text;a&&href",
      \u4E00\u7EA7: 'js:let body=input.split("#")[1];let t=Math.round(new Date/1e3).toString();let key=md5("DS"+t+"DCC147D11943AF75");let url=input.split("#")[0];body=body+"&time="+t+"&key="+key;print(body);fetch_params.body=body;let html=post(url,fetch_params);let data=JSON.parse(html);VODS=data.list.map(function(it){it.vod_pic=urljoin2(input.split("/i")[0],it.vod_pic);return it});',
      \u4E8C\u7EA7: {
        "title": ".slide-info-title&&Text;.slide-info:eq(3)--strong&&Text",
        "img": ".detail-pic&&data-original",
        "desc": ".fraction&&Text;.slide-info-remarks:eq(1)&&Text;.slide-info-remarks:eq(2)&&Text;.slide-info:eq(2)--strong&&Text;.slide-info:eq(1)--strong&&Text",
        "content": "#height_limit&&Text",
        "tabs": ".anthology.wow.fadeInUp.animated&&.swiper-wrapper&&a",
        "tab_text": ".swiper-slide&&Text",
        "lists": ".anthology-list-box:eq(#id) li"
      },
      \u641C\u7D22: "json:list;name;pic;;id"
    }
  };
  return JSON.parse(JSON.stringify(mubanDict2));
}
var mubanDict = getMubans();
var muban2 = getMubans();
var __default = { muban: muban2, getMubans };

// lib/gbk.js
function gbkTool() {
  var data = (function(zipData) {
    var re2 = zipData.replace(/#(\d+)\$/g, function(a2, b2) {
      return Array(+b2 + 3).join("#");
    }).replace(/#/g, "####").replace(/(\w\w):([\w#]+)(?:,|$)/g, function(a2, hd, dt2) {
      return dt2.replace(/../g, function(a3) {
        if (a3 != "##") {
          return hd + a3;
        } else {
          return a3;
        }
      });
    });
    return re2;
  })("4e:020405060f12171f20212326292e2f313335373c40414244464a5155575a5b6263646567686a6b6c6d6e6f727475767778797a7b7c7d7f808182838485878a#909697999c9d9ea3aaafb0b1b4b6b7b8b9bcbdbec8cccfd0d2dadbdce0e2e6e7e9edeeeff1f4f8f9fafcfe,4f:00020304050607080b0c12131415161c1d212328292c2d2e31333537393b3e3f40414244454748494a4b4c525456616266686a6b6d6e7172757778797a7d8081828586878a8c8e909293959698999a9c9e9fa1a2a4abadb0b1b2b3b4b6b7b8b9babbbcbdbec0c1c2c6c7c8c9cbcccdd2d3d4d5d6d9dbe0e2e4e5e7ebecf0f2f4f5f6f7f9fbfcfdff,50:000102030405060708090a#0b0e1011131516171b1d1e20222324272b2f303132333435363738393b3d3f404142444546494a4b4d5051525354565758595b5d5e5f6061626364666768696a6b6d6e6f70717273747578797a7c7d818283848687898a8b8c8e8f909192939495969798999a9b9c9d9e9fa0a1a2a4a6aaabadaeafb0b1b3b4b5b6b7b8b9bcbdbebfc0c1c2c3c4c5c6c7c8c9cacbcccdced0d1d2d3d4d5d7d8d9dbdcdddedfe0e1e2e3e4e5e8e9eaebeff0f1f2f4f6f7f8f9fafcfdfeff,51:00010203040508#090a0c0d0e0f1011131415161718191a1b1c1d1e1f2022232425262728292a2b2c2d2e2f303132333435363738393a3b3c3d3e42474a4c4e4f5052535758595b5d5e5f606163646667696a6f727a7e7f838486878a8b8e8f90919394989a9d9e9fa1a3a6a7a8a9aaadaeb4b8b9babebfc1c2c3c5c8cacdced0d2d3d4d5d6d7d8d9dadcdedfe2e3e5e6e7e8e9eaeceef1f2f4f7fe,52:0405090b0c0f101314151c1e1f2122232526272a2c2f313234353c3e4445464748494b4e4f5253555758#595a5b5d5f6062636466686b6c6d6e7071737475767778797a7b7c7e808384858687898a8b8c8d8e8f91929495969798999a9ca4a5a6a7aeafb0b4b5b6b7b8b9babbbcbdc0c1c2c4c5c6c8cacccdcecfd1d3d4d5d7d9dadbdcdddee0e1e2e3e5e6e7e8e9eaebecedeeeff1f2f3f4f5f6f7f8fbfcfd,53:0102030407090a0b0c0e11121314181b1c1e1f2224252728292b2c2d2f3031323334353637383c3d404244464b4c4d505458595b5d65686a6c6d7276797b7c7d7e80818387888a8e8f#90919293949697999b9c9ea0a1a4a7aaabacadafb0b1b2b3b4b5b7b8b9babcbdbec0c3c4c5c6c7cecfd0d2d3d5dadcdddee1e2e7f4fafeff,54:000205070b1418191a1c2224252a303336373a3d3f4142444547494c4d4e4f515a5d5e5f6061636567696a6b6c6d6e6f7074797a7e7f8183858788898a8d919397989c9e9fa0a1a2a5aeb0b2b5b6b7b9babcbec3c5cacbd6d8dbe0e1e2e3e4ebeceff0f1f4f5f6f7f8f9fbfe,55:0002030405080a0b0c0d0e121315161718191a1c1d1e1f212526#28292b2d3234353638393a3b3d40424547484b4c4d4e4f515253545758595a5b5d5e5f60626368696b6f7071727374797a7d7f85868c8d8e9092939596979a9b9ea0a1a2a3a4a5a6a8a9aaabacadaeafb0b2b4b6b8babcbfc0c1c2c3c6c7c8cacbcecfd0d5d7d8d9dadbdee0e2e7e9edeef0f1f4f6f8f9fafbfcff,56:0203040506070a0b0d1011121314151617191a1c1d202122252628292a2b2e2f30333537383a3c3d3e404142434445464748494a4b4f5051525355565a5b5d5e5f6061#636566676d6e6f70727374757778797a7d7e7f80818283848788898a8b8c8d9091929495969798999a9b9c9d9e9fa0a1a2a4a5a6a7a8a9aaabacadaeb0b1b2b3b4b5b6b8b9babbbdbebfc0c1c2c3c4c5c6c7c8c9cbcccdcecfd0d1d2d3d5d6d8d9dce3e5e6e7e8e9eaeceeeff2f3f6f7f8fbfc,57:00010205070b0c0d0e0f101112131415161718191a1b1d1e202122242526272b313234353637383c3d3f414344454648494b52535455565859626365676c6e707172747578797a7d7e7f80#818788898a8d8e8f90919495969798999a9c9d9e9fa5a8aaacafb0b1b3b5b6b7b9babbbcbdbebfc0c1c4c5c6c7c8c9cacccdd0d1d3d6d7dbdcdee1e2e3e5e6e7e8e9eaebeceef0f1f2f3f5f6f7fbfcfeff,58:0103040508090a0c0e0f101213141617181a1b1c1d1f222325262728292b2c2d2e2f31323334363738393a3b3c3d3e3f4041424345464748494a4b4e4f505253555657595a5b5c5d5f6061626364666768696a6d6e6f707172737475767778797a7b7c7d7f82848687888a8b8c#8d8e8f909194959697989b9c9da0a1a2a3a4a5a6a7aaabacadaeafb0b1b2b3b4b5b6b7b8b9babbbdbebfc0c2c3c4c6c7c8c9cacbcccdcecfd0d2d3d4d6d7d8d9dadbdcdddedfe0e1e2e3e5e6e7e8e9eaedeff1f2f4f5f7f8fafbfcfdfeff,59:000103050608090a0b0c0e1011121317181b1d1e2021222326282c30323335363b3d3e3f404345464a4c4d505253595b5c5d5e5f616364666768696a6b6c6d6e6f70717275777a7b7c7e7f8085898b8c8e8f90919495989a9b9c9d9fa0a1a2a6#a7acadb0b1b3b4b5b6b7b8babcbdbfc0c1c2c3c4c5c7c8c9cccdcecfd5d6d9dbdedfe0e1e2e4e6e7e9eaebedeeeff0f1f2f3f4f5f6f7f8fafcfdfe,5a:00020a0b0d0e0f101214151617191a1b1d1e2122242627282a2b2c2d2e2f3033353738393a3b3d3e3f414243444547484b4c4d4e4f5051525354565758595b5c5d5e5f60616364656668696b6c6d6e6f7071727378797b7c7d7e808182838485868788898a8b8c8d8e8f9091939495969798999c9d9e9fa0a1a2a3a4a5a6a7a8a9abac#adaeafb0b1b4b6b7b9babbbcbdbfc0c3c4c5c6c7c8cacbcdcecfd0d1d3d5d7d9dadbdddedfe2e4e5e7e8eaecedeeeff0f2f3f4f5f6f7f8f9fafbfcfdfeff,5b:0001020304050607080a0b0c0d0e0f10111213141518191a1b1c1d1e1f202122232425262728292a2b2c2d2e2f303133353638393a3b3c3d3e3f4142434445464748494a4b4c4d4e4f52565e606167686b6d6e6f7274767778797b7c7e7f82868a8d8e90919294969fa7a8a9acadaeafb1b2b7babbbcc0c1c3c8c9cacbcdcecf#d1d4d5d6d7d8d9dadbdce0e2e3e6e7e9eaebecedeff1f2f3f4f5f6f7fdfe,5c:0002030507080b0c0d0e10121317191b1e1f2021232628292a2b2d2e2f303233353637434446474c4d5253545657585a5b5c5d5f62646768696a6b6c6d70727374757677787b7c7d7e808384858687898a8b8e8f9293959d9e9fa0a1a4a5a6a7a8aaaeafb0b2b4b6b9babbbcbec0c2c3c5c6c7c8c9cacccdcecfd0d1d3d4d5d6d7d8dadbdcdddedfe0e2e3e7e9ebeceeeff1f2f3f4f5f6f7f8f9fafcfdfeff,5d:00#01040508090a0b0c0d0f10111213151718191a1c1d1f2021222325282a2b2c2f3031323335363738393a3b3c3f4041424344454648494d4e4f5051525354555657595a5c5e5f6061626364656667686a6d6e7071727375767778797a7b7c7d7e7f8081838485868788898a8b8c8d8e8f9091929394959697989a9b9c9e9fa0a1a2a3a4a5a6a7a8a9aaabacadaeafb0b1b2b3b4b5b6b8b9babbbcbdbebfc0c1c2c3c4c6c7c8c9cacbcccecfd0d1d2d3d4d5d6d7d8d9dadcdfe0e3e4eaeced#f0f5f6f8f9fafbfcff,5e:000407090a0b0d0e1213171e1f20212223242528292a2b2c2f303233343536393a3e3f404143464748494a4b4d4e4f50515253565758595a5c5d5f60636465666768696a6b6c6d6e6f70717577797e8182838588898c8d8e92989b9da1a2a3a4a8a9aaabacaeafb0b1b2b4babbbcbdbfc0c1c2c3c4c5c6c7c8cbcccdcecfd0d4d5d7d8d9dadcdddedfe0e1e2e3e4e5e6e7e9ebecedeeeff0f1f2f3f5f8f9fbfcfd,5f:050607090c0d0e10121416191a1c1d1e21222324#282b2c2e30323334353637383b3d3e3f4142434445464748494a4b4c4d4e4f5154595a5b5c5e5f60636567686b6e6f72747576787a7d7e7f83868d8e8f919394969a9b9d9e9fa0a2a3a4a5a6a7a9abacafb0b1b2b3b4b6b8b9babbbebfc0c1c2c7c8cacbced3d4d5dadbdcdedfe2e3e5e6e8e9eceff0f2f3f4f6f7f9fafc,60:0708090b0c10111317181a1e1f2223242c2d2e3031323334363738393a3d3e404445464748494a4c4e4f5153545657585b5c5e5f606165666e71727475777e80#8182858687888a8b8e8f909193959798999c9ea1a2a4a5a7a9aaaeb0b3b5b6b7b9babdbebfc0c1c2c3c4c7c8c9cccdcecfd0d2d3d4d6d7d9dbdee1e2e3e4e5eaf1f2f5f7f8fbfcfdfeff,61:02030405070a0b0c1011121314161718191b1c1d1e21222528292a2c2d2e2f303132333435363738393a3b3c3d3e4041424344454647494b4d4f50525354565758595a5b5c5e5f606163646566696a6b6c6d6e6f717273747678797a7b7c7d7e7f808182838485868788898a8c8d8f9091929395#969798999a9b9c9e9fa0a1a2a3a4a5a6aaabadaeafb0b1b2b3b4b5b6b8b9babbbcbdbfc0c1c3c4c5c6c7c9cccdcecfd0d3d5d6d7d8d9dadbdcdddedfe0e1e2e3e4e5e7e8e9eaebecedeeeff0f1f2f3f4f6f7f8f9fafbfcfdfe,62:00010203040507091314191c1d1e2023262728292b2d2f303132353638393a3b3c424445464a4f50555657595a5c5d5e5f6061626465687172747577787a7b7d818283858687888b8c8d8e8f9094999c9d9ea3a6a7a9aaadaeafb0b2b3b4b6b7b8babec0c1#c3cbcfd1d5dddee0e1e4eaebf0f2f5f8f9fafb,63:00030405060a0b0c0d0f10121314151718191c2627292c2d2e30313334353637383b3c3e3f40414447484a51525354565758595a5b5c5d60646566686a6b6c6f707273747578797c7d7e7f81838485868b8d9193949597999a9b9c9d9e9fa1a4a6abafb1b2b5b6b9bbbdbfc0c1c2c3c5c7c8cacbccd1d3d4d5d7d8d9dadbdcdddfe2e4e5e6e7e8ebeceeeff0f1f3f5f7f9fafbfcfe,64:0304060708090a0d0e111215161718191a1d1f222324#252728292b2e2f3031323335363738393b3c3e404243494b4c4d4e4f505153555657595a5b5c5d5f60616263646566686a6b6c6e6f70717273747576777b7c7d7e7f8081838688898a8b8c8d8e8f90939497989a9b9c9d9fa0a1a2a3a5a6a7a8aaabafb1b2b3b4b6b9bbbdbebfc1c3c4c6c7c8c9cacbcccfd1d3d4d5d6d9dadbdcdddfe0e1e3e5e7e8e9eaebecedeeeff0f1f2f3f4f5f6f7f8f9fafbfcfdfeff,65:01020304050607080a0b0c0d0e0f10111314151617191a1b1c1d1e1f2021#222324262728292a2c2d30313233373a3c3d404142434446474a4b4d4e5052535457585a5c5f606164656768696a6d6e6f7173757678797a7b7c7d7e7f8081828384858688898a8d8e8f92949596989a9d9ea0a2a3a6a8aaacaeb1b2b3b4b5b6b7b8babbbebfc0c2c7c8c9cacdd0d1d3d4d5d8d9dadbdcdddedfe1e3e4eaebf2f3f4f5f8f9fbfcfdfeff,66:0104050708090b0d1011121617181a1b1c1e2122232426292a2b2c2e3032333738393a3b3d3f40424445464748494a4d4e505158#595b5c5d5e6062636567696a6b6c6d7172737578797b7c7d7f808183858688898a8b8d8e8f909293949598999a9b9c9e9fa0a1a2a3a4a5a6a9aaabacadafb0b1b2b3b5b6b7b8babbbcbdbfc0c1c2c3c4c5c6c7c8c9cacbcccdcecfd0d1d2d3d4d5d6d7d8dadedfe0e1e2e3e4e5e7e8eaebecedeeeff1f5f6f8fafbfd,67:010203040506070c0e0f1112131618191a1c1e20212223242527292e303233363738393b3c3e3f414445474a4b4d5254555758595a5b5d62636466676b6c6e717476#78797a7b7d8082838586888a8c8d8e8f9192939496999b9fa0a1a4a6a9acaeb1b2b4b9babbbcbdbebfc0c2c5c6c7c8c9cacbcccdced5d6d7dbdfe1e3e4e6e7e8eaebedeef2f5f6f7f8f9fafbfcfe,68:01020304060d1012141518191a1b1c1e1f20222324252627282b2c2d2e2f30313435363a3b3f474b4d4f52565758595a5b5c5d5e5f6a6c6d6e6f707172737578797a7b7c7d7e7f8082848788898a8b8c8d8e90919294959698999a9b9c9d9e9fa0a1a3a4a5a9aaabacaeb1b2b4b6b7b8#b9babbbcbdbebfc1c3c4c5c6c7c8cacccecfd0d1d3d4d6d7d9dbdcdddedfe1e2e4e5e6e7e8e9eaebecedeff2f3f4f6f7f8fbfdfeff,69:00020304060708090a0c0f11131415161718191a1b1c1d1e21222325262728292a2b2c2e2f313233353637383a3b3c3e4041434445464748494a4b4c4d4e4f50515253555658595b5c5f616264656768696a6c6d6f7072737475767a7b7d7e7f8183858a8b8c8e8f909192939697999a9d9e9fa0a1a2a3a4a5a6a9aaacaeafb0b2b3b5b6b8b9babcbd#bebfc0c2c3c4c5c6c7c8c9cbcdcfd1d2d3d5d6d7d8d9dadcdddee1e2e3e4e5e6e7e8e9eaebeceeeff0f1f3f4f5f6f7f8f9fafbfcfe,6a:000102030405060708090b0c0d0e0f10111213141516191a1b1c1d1e20222324252627292b2c2d2e30323334363738393a3b3c3f40414243454648494a4b4c4d4e4f515253545556575a5c5d5e5f60626364666768696a6b6c6d6e6f70727374757677787a7b7d7e7f81828385868788898a8b8c8d8f929394959698999a9b9c9d9e9fa1a2a3a4a5a6#a7a8aaadaeafb0b1b2b3b4b5b6b7b8b9babbbcbdbebfc0c1c2c3c4c5c6c7c8c9cacbcccdcecfd0d1d2d3d4d5d6d7d8d9dadbdcdddedfe0e1e2e3e4e5e6e7e8e9eaebecedeeeff0f1f2f3f4f5f6f7f8f9fafbfcfdfeff,6b:000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f252628292a2b2c2d2e2f303133343536383b3c3d3f4041424445484a4b4d4e4f5051525354555657585a5b5c5d5e5f606168696b6c6d6e6f7071727374757677787a7d7e7f808588#8c8e8f909194959798999c9d9e9fa0a2a3a4a5a6a7a8a9abacadaeafb0b1b2b6b8b9babbbcbdbec0c3c4c6c7c8c9caccced0d1d8dadcdddedfe0e2e3e4e5e6e7e8e9ecedeef0f1f2f4f6f7f8fafbfcfeff,6c:000102030408090a0b0c0e12171c1d1e2023252b2c2d31333637393a3b3c3e3f434445484b4c4d4e4f5152535658595a62636566676b6c6d6e6f71737577787a7b7c7f8084878a8b8d8e9192959697989a9c9d9ea0a2a8acafb0b4b5b6b7bac0c1c2c3c6c7c8cbcdcecfd1d2d8#d9dadcdddfe4e6e7e9ecedf2f4f9ff,6d:000203050608090a0d0f101113141516181c1d1f20212223242628292c2d2f30343637383a3f404244494c50555657585b5d5f6162646567686b6c6d707172737576797a7b7d7e7f8081838486878a8b8d8f9092969798999a9ca2a5acadb0b1b3b4b6b7b9babbbcbdbec1c2c3c8c9cacdcecfd0d2d3d4d5d7dadbdcdfe2e3e5e7e8e9eaedeff0f2f4f5f6f8fafdfeff,6e:0001020304060708090b0f12131518191b1c1e1f222627282a2c2e30313335#3637393b3c3d3e3f40414245464748494a4b4c4f5051525557595a5c5d5e606162636465666768696a6c6d6f707172737475767778797a7b7c7d8081828487888a8b8c8d8e91929394959697999a9b9d9ea0a1a3a4a6a8a9abacadaeb0b3b5b8b9bcbebfc0c3c4c5c6c8c9cacccdced0d2d6d8d9dbdcdde3e7eaebecedeeeff0f1f2f3f5f6f7f8fafbfcfdfeff,6f:000103040507080a0b0c0d0e101112161718191a1b1c1d1e1f212223252627282c2e303234353738393a3b3c3d3f404142#43444548494a4c4e4f5051525354555657595a5b5d5f60616364656768696a6b6c6f707173757677797b7d7e7f808182838586878a8b8f909192939495969798999a9b9d9e9fa0a2a3a4a5a6a8a9aaabacadaeafb0b1b2b4b5b7b8babbbcbdbebfc1c3c4c5c6c7c8cacbcccdcecfd0d3d4d5d6d7d8d9dadbdcdddfe2e3e4e5e6e7e8e9eaebecedf0f1f2f3f4f5f6f7f8f9fafbfcfdfeff,70:000102030405060708090a0b0c0d0e0f1012131415161718191c1d1e1f2021222425262728292a#2b2c2d2e2f30313233343637383a3b3c3d3e3f404142434445464748494a4b4d4e505152535455565758595a5b5c5d5f606162636465666768696a6e7172737477797a7b7d818283848687888b8c8d8f90919397989a9b9e9fa0a1a2a3a4a5a6a7a8a9aab0b2b4b5b6babebfc4c5c6c7c9cbcccdcecfd0d1d2d3d4d5d6d7dadcdddee0e1e2e3e5eaeef0f1f2f3f4f5f6f8fafbfcfeff,71:0001020304050607080b0c0d0e0f111214171b1c1d1e1f2021222324252728292a2b2c2d2e323334#353738393a3b3c3d3e3f4041424344464748494b4d4f505152535455565758595a5b5d5f6061626365696a6b6c6d6f707174757677797b7c7e7f8081828385868788898b8c8d8e909192939596979a9b9c9d9ea1a2a3a4a5a6a7a9aaabadaeafb0b1b2b4b6b7b8babbbcbdbebfc0c1c2c4c5c6c7c8c9cacbcccdcfd0d1d2d3d6d7d8d9dadbdcdddedfe1e2e3e4e6e8e9eaebecedeff0f1f2f3f4f5f6f7f8fafbfcfdfeff,72:0001020304050708090a0b0c0d0e0f101112131415161718191a#1b1c1e1f2021222324252627292b2d2e2f3233343a3c3e40414243444546494a4b4e4f505153545557585a5c5e60636465686a6b6c6d707173747677787b7c7d828385868788898c8e9091939495969798999a9b9c9d9ea0a1a2a3a4a5a6a7a8a9aaabaeb1b2b3b5babbbcbdbebfc0c5c6c7c9cacbcccfd1d3d4d5d6d8dadb#95$,30:000102,00b702:c9c7,00a830:0305,2014ff5e20:162618191c1d,30:141508090a0b0c0d0e0f16171011,00:b1d7f7,22:362728110f2a2908371aa52520,231222:992b2e614c483d1d606e6f64651e3534,26:4240,00b020:3233,2103ff0400a4ff:e0e1,203000a7211626:0605,25:cbcfcec7c6a1a0b3b2,203b21:92909193,30:13#95$,21:70717273747576777879#4$,24:88898a8b8c8d8e8f909192939495969798999a9b7475767778797a7b7c7d7e7f808182838485868760616263646566676869##,32:20212223242526272829##,21:606162636465666768696a6b#97$,ff:010203e505060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f202122232425262728292a2b2c2d2e2f303132333435363738393a3b3c3d3e3f404142434445464748494a4b4c4d4e4f505152535455565758595a5b5c5de3#95$,30:4142434445464748494a4b4c4d4e4f505152535455565758595a5b5c5d5e5f606162636465666768696a6b6c6d6e6f707172737475767778797a7b7c7d7e7f808182838485868788898a8b8c8d8e8f90919293#106$a1a2a3a4a5a6a7a8a9aaabacadaeafb0b1b2b3b4b5b6b7b8b9babbbcbdbebfc0c1c2c3c4c5c6c7c8c9cacbcccdcecfd0d1d2d3d4d5d6d7d8d9dadbdcdddedfe0e1e2e3e4e5e6e7e8e9eaebecedeeeff0f1f2f3f4f5f6#103$,03:9192939495969798999a9b9c9d9e9fa0a1a3a4a5a6a7a8a9#6$b1b2b3b4b5b6b7b8b9babbbcbdbebfc0c1c3c4c5c6c7c8c9#5$,fe:3536393a3f403d3e41424344##3b3c373831#3334#104$,04:10111213141501161718191a1b1c1d1e1f202122232425262728292a2b2c2d2e2f#13$30313233343551363738393a3b3c3d3e3f404142434445464748494a4b4c4d4e4f#11$,02:cacbd9,20:13152535,21:050996979899,22:151f23526667bf,25:505152535455565758595a5b5c5d5e5f606162636465666768696a6b6c6d6e6f7071727381828384858687#88898a8b8c8d8e8f939495bcbde2e3e4e5,2609229530:121d1e#9$,010100e101ce00e0011300e9011b00e8012b00ed01d000ec014d00f301d200f2016b00fa01d400f901:d6d8dadc,00:fcea,0251e7c701:4448,e7c802:61#2$,31:05060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f20212223242526272829#19$,30:212223242526272829,32a333:8e8f9c9d9ea1c4ced1d2d5,fe30ff:e2e4#,212132:31#,20:10#1$,30:fc9b9cfdfe069d9e,fe:494a4b4c4d4e4f50515254555657595a5b5c5d5e5f6061#626364656668696a6b,e7:e7e8e9eaebecedeeeff0f1f2f3,30:07#11$,25:000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f202122232425262728292a2b2c2d2e2f303132333435363738393a3b3c3d3e3f404142434445464748494a4b#13$,72:dcdddfe2e3e4e5e6e7eaebf5f6f9fdfeff,73:00020405060708090b0c0d0f1011121418191a1f2023242627282d2f30323335363a3b3c3d404142434445464748#494a4b4c4e4f515354555658595a5b5c5d5e5f6162636465666768696a6b6e7071#92$72737475767778797a7b7c7d7f808182838586888a8c8d8f90929394959798999a9c9d9ea0a1a3a4a5a6a7a8aaacadb1b4b5b6b8b9bcbdbebfc1c3c4c5c6c7#cbccced2d3d4d5d6d7d8dadbdcdddfe1e2e3e4e6e8eaebeceeeff0f1f3f4f5f6f7#92$f8f9fafbfcfdfeff,74:0001020407080b0c0d0e1112131415161718191c1d1e1f2021232427292b2d2f31323738393a3b3d3e3f4042434445464748494a4b4c4d#4e4f505152535456585d606162636465666768696a6b6c6e6f717273747578797a#92$7b7c7d7f8284858688898a8c8d8f9192939495969798999a9b9d9fa0a1a2a3a4a5a6aaabacadaeafb0b1b2b3b4b5b6b7b8b9bbbcbdbebfc0c1c2c3c4c5c6c7#c8c9cacbcccdcecfd0d1d3d4d5d6d7d8d9dadbdddfe1e5e7e8e9eaebecedf0f1f2#92$f3f5f8f9fafbfcfdfe,75:0001020305060708090a0b0c0e1012141516171b1d1e202122232426272a2e3436393c3d3f414243444647494a4d5051525355565758#5d5e5f60616263646768696b6c6d6e6f7071737576777a7b7c7d7e808182848587#92$88898a8c8d8e909395989b9c9ea2a6a7a8a9aaadb6b7babbbfc0c1c6cbcccecfd0d1d3d7d9dadcdddfe0e1e5e9ecedeeeff2f3f5f6f7f8fafbfdfe,76:02040607#08090b0d0e0f11121314161a1c1d1e212327282c2e2f31323637393a3b3d414244#92$45464748494a4b4e4f50515253555758595a5b5d5f6061626465666768696a6c6d6e7071727374757677797a7c7f80818385898a8c8d8f9092949597989a9b#9c9d9e9fa0a1a2a3a5a6a7a8a9aaabacadafb0b3b5b6b7b8b9babbbcbdbec0c1c3,554a963f57c3632854ce550954c076:914c,853c77ee827e788d72319698978d6c285b894ffa630966975cb880fa684880ae660276ce51f9655671ac7ff1888450b2596561ca6fb382ad634c625253ed54277b06516b75a45df462d48dcb9776628a8019575d97387f627238767d67cf767e64464f708d2562dc7a17659173ed642c6273822c9881677f724862:6ecc,4f3474e3534a529e7eca90a65e2e6886699c81807ed168d278c5868c9551508d8c2482de80de53058912526576:c4c7c9cbccd3d5d9dadcdddee0e1e2e3e4e6e7e8e9eaebecedf0f3f5f6f7fafbfdff,77:00020305060a0c0e0f1011121314151617181b1c1d1e21232425272a2b#2c2e3031323334393b3d3e3f4244454648494a4b4c4d4e4f52535455565758595c,858496f94fdd582199715b9d62:b1a5,66b48c799c8d7206676f789160b253:5117,8f8880cc8d1d94a1500d72c8590760eb711988ab595482ef672c7b285d297ef7752d6cf58e668ff8903c9f3b6bd491197b145f7c78a784d6853d6b:d5d9d6,5e:0187,75f995ed655d5f:0ac5,8f9f58c181c2907f965b97ad8fb97f168d2c62414fbf53:d85e,8f:a8a9ab,904d68075f6a819888689cd6618b522b762a5f6c658c6fd26ee85bbe644851:75b0,67c44e1979c9997c70b377:5d5e5f606467696a6d6e6f7071727374757677787a7b7c818283868788898a8b8f90939495969798999a9b9c9d9ea1a3a4a6a8abadaeafb1b2b4b6b7b8b9ba#bcbec0c1c2c3c4c5c6c7c8c9cacbcccecfd0d1d2d3d4d5d6d8d9dadddedfe0e1e4,75c55e7673bb83e064ad62e894b56ce2535a52c3640f94c27b944f2f5e1b823681:168a,6e246cca9a736355535c54fa886557e04e0d5e036b657c3f90e8601664e6731c88c16750624d8d22776c8e2991c75f6983dc8521991053c286956b8b60:ede8,707f82:cd31,4ed36ca785cf64cd7cd969fd66f9834953957b564fa7518c6d4b5c428e6d63d253c983:2c36,67e578b4643d5bdf5c945dee8be762c667f48c7a640063ba8749998b8c177f2094f24ea7961098a4660c731677:e6e8eaeff0f1f2f4f5f7f9fafbfc,78:0304050607080a0b0e0f101315191b1e20212224282a2b2e2f31323335363d3f414243444648494a4b4d4f51535458595a#5b5c5e5f606162636465666768696f7071727374757678797a7b7d7e7f80818283,573a5c1d5e38957f507f80a05382655e7545553150218d856284949e671d56326f6e5de2543570928f66626f64a463a35f7b6f8890f481e38fb05c1866685ff16c8996488d81886c649179f057ce6a59621054484e587a0b60e96f848bda627f901e9a8b79e4540375f4630153196c608fdf5f1b9a70803b9f7f4f885c3a8d647fc565a570bd51:45b2,866b5d075ba062bd916c75748e0c7a2061017b794ec77ef877854e1181ed521d51fa6a7153a88e87950496cf6ec19664695a78:848586888a8b8f9092949596999d9ea0a2a4a6a8a9aaabacadaeafb5b6b7b8babbbcbdbfc0c2c3c4c6c7c8cccdcecfd1d2d3d6d7d8dadbdcdddedfe0e1e2e3#e4e5e6e7e9eaebedeeeff0f1f3f5f6f8f9fbfcfdfeff,79:00020304060708090a0b0c,784050a877d7641089e6590463e35ddd7a7f693d4f20823955984e3275ae7a975e:628a,95ef521b5439708a6376952457826625693f918755076df37eaf882262337ef075b5832878c196cc8f9e614874f78bcd6b64523a8d506b21806a847156f153064e:ce1b,51d17c97918b7c074fc38e7f7be17a9c64675d1450ac810676017cb96dec7fe067515b:58f8,78cb64:ae13,63:aa2b,9519642d8fbe7b5476296253592754466b7950a362345e266b864ee38d37888b5f85902e79:0d0e0f1011121415161718191a1b1c1d1f2021222325262728292a2b2c2d2e2f3031323335363738393d3f42434445474a4b4c4d4e4f505152545558596163#6466696a6b6c6e70717273747576797b7c7d7e7f8283868788898b8c8d8e909192,6020803d62c54e39535590f863b880c665e66c2e4f4660ee6de18bde5f3986cb5f536321515a83616863520063638e4850125c9b79775bfc52307a3b60bc905376d75f:b797,76848e6c706f767b7b4977aa51f3909358244f4e6ef48fea654c7b1b72c46da47fdf5ae162b55e95573084827b2c5e1d5f1f90127f1498a063826ec7789870b95178975b57ab75354f4375385e9760e659606dc06bbf788953fc96d551cb52016389540a94938c038dcc7239789f87768fed8c0d53e079:939495969798999b9c9d9e9fa0a1a2a3a4a5a6a8a9aaabacadaeafb0b1b2b4b5b6b7b8bcbfc2c4c5c7c8cacccecfd0d3d4d6d7d9dadbdcdddee0e1e2e5e8ea#eceef1f2f3f4f5f6f7f9fafcfeff,7a:0104050708090a0c0f10111213151618191b1c,4e0176ef53ee948998769f0e952d5b9a8ba24e:221c,51ac846361c252a8680b4f97606b51bb6d1e515c6296659796618c46901775d890fd77636bd272:8aec,8bfb583577798d4c675c9540809a5ea66e2159927aef77ed953b6bb565ad7f0e58065151961f5bf958a954288e726566987f56e4949d76fe9041638754c659:1a3a,579b8eb267358dfa8235524160f0581586fe5ce89e454fc4989d8bb95a2560765384627c904f9102997f6069800c513f80335c1499756d314e8c7a:1d1f21222425262728292a2b2c2d2e2f303132343536383a3e4041424344454748494a4b4c4d4e4f50525354555658595a5b5c5d5e5f606162636465666768#696a6b6c6d6e6f717273757b7c7d7e828587898a8b8c8e8f909394999a9b9ea1a2,8d3053d17f5a7b4f4f104e4f96006cd573d085e95e06756a7ffb6a0a77fe94927e4151e170e653cd8fd483038d2972af996d6cdb574a82b365b980aa623f963259a84eff8bbf7eba653e83f2975e556198de80a5532a8bfd542080ba5e9f6cb88d3982ac915a54296c1b52067eb7575f711a6c7e7c89594b4efd5fff61247caa4e305c0167ab87025cf0950b98ce75af70fd902251af7f1d8bbd594951e44f5b5426592b657780a45b7562:76c2,8f905e456c1f7b264f:0fd8,670d7a:a3a4a7a9aaabaeafb0b1b2b4b5b6b7b8b9babbbcbdbec0c1c2c3c4c5c6c7c8c9cacccdcecfd0d1d2d3d4d5d7d8dadbdcdde1e2e4e7e8e9eaebeceef0f1f2f3#f4f5f6f7f8fbfcfe,7b:0001020507090c0d0e1012131617181a1c1d1f21222327292d,6d:6eaa,798f88b15f17752b629a8f854fef91dc65a781:2f51,5e9c81508d74526f89868d4b590d50854ed8961c723681798d1f5bcc8ba3964459877f1a549056:760e,8be565396982949976d66e895e72751867:46d1,7aff809d8d76611f79c665628d635188521a94a27f38809b7eb25c976e2f67607bd9768b9ad8818f7f947cd5641e95507a3f54:4ae5,6b4c640162089e3d80f3759952729769845b683c86e496:0194,94ec4e2a54047ed968398ddf801566f45e9a7fb97b:2f303234353637393b3d3f404142434446484a4d4e535557595c5e5f61636465666768696a6b6c6d6f70737476787a7c7d7f81828384868788898a8b8c8e8f#9192939698999a9b9e9fa0a3a4a5aeafb0b2b3b5b6b7b9babbbcbdbebfc0c2c3c4,57c2803f68975de5653b529f606d9f9a4f9b8eac516c5bab5f135de96c5e62f18d21517194a952fe6c9f82df72d757a267848d2d591f8f9c83c754957b8d4f306cbd5b6459d19f1353e486ca9aa88c3780a16545987e56fa96c7522e74dc52505be1630289024e5662d0602a68fa51735b9851a089c27ba199867f5060ef704c8d2f51495e7f901b747089c4572d78455f529f9f95fa8f689b3c8be17678684267dc8d:ea35,523d8f8a6eda68cd950590ed56fd679c88f98fc754c87b:c5c8c9cacbcdcecfd0d2d4d5d6d7d8dbdcdedfe0e2e3e4e7e8e9ebecedeff0f2f3f4f5f6f8f9fafbfdff,7c:0001020304050608090a0d0e101112131415171819#1a1b1c1d1e20212223242528292b2c2d2e2f3031323334353637393a3b3c3d3e42,9ab85b696d776c264ea55bb39a87916361a890af97e9542b6db55bd251fd558a7f:55f0,64bc634d65f161be608d710a6c:5749,592f676d822a58d5568e8c6a6beb90dd597d801753f76d695475559d83:77cf,683879be548c4f55540876d28c8996026cb36db88d6b89109e648d3a563f9ed175d55f8872e0606854fc4ea86a2a886160528f7054c470d886799e3f6d2a5b8f5f187ea255894faf7334543c539a501954:0e7c,4e4e5ffd745a58f6846b80e1877472d07cca6e567c:434445464748494a4b4c4e4f505152535455565758595a5b5c5d5e5f606162636465666768696a6b6c6d6e6f70717275767778797a7e7f8081828384858687#888a8b8c8d8e8f90939496999a9ba0a1a3a6a7a8a9abacadafb0b4b5b6b7b8babb,5f27864e552c62a44e926caa623782b154d7534e733e6ed1753b521253168bdd69d05f8a60006dee574f6b2273af68538fd87f13636260a3552475ea8c6271156da35ba65e7b8352614c9ec478fa87577c27768751f060f6714c66435e4c604d8c0e707063258f895fbd606286d456de6bc160946167534960e066668d3f79fd4f1a70e96c478b:b3f2,7ed88364660f5a5a9b426d:51f7,8c416d3b4f19706b83b7621660d1970d8d27797851fb57:3efa,673a75787a3d79ef7b957c:bfc0c2c3c4c6c9cbcecfd0d1d2d3d4d8dadbdddee1e2e3e4e5e6e7e9eaebecedeef0f1f2f3f4f5f6f7f9fafcfdfeff,7d:000102030405060708090b0c0d0e0f10#1112131415161718191a1b1c1d1e1f212324252628292a2c2d2e30313233343536,808c99658ff96fc08ba59e2159ec7ee97f095409678168d88f917c4d96c653ca602575be6c7253735ac97ea7632451e0810a5df184df628051805b634f0e796d524260b86d4e5b:c4c2,8b:a1b0,65e25fcc964559937e:e7aa,560967b759394f735bb652a0835a988a8d3e753294be50477a3c4ef767b69a7e5ac16b7c76d1575a5c167b3a95f4714e517c80a9827059787f04832768c067ec78:b177,62e363617b804fed526a51cf835069db92748d:f531,89c1952e7bad4ef67d:3738393a3b3c3d3e3f404142434445464748494a4b4c4d4e4f505152535455565758595a5b5c5d5e5f606162636465666768696a6b6c6d6f70717273747576#78797a7b7c7d7e7f808182838485868788898a8b8c8d8e8f909192939495969798,506582305251996f6e:1085,6da75efa50f559dc5c066d466c5f7586848b686859568bb253209171964d854969127901712680f64ea490ca6d479a845a0756bc640594f077eb4fa5811a72e189d2997a7f347ede527f655991758f:7f83,53eb7a9663:eda5,768679f888579636622a52ab8282685467706377776b7aed6d017ed389e359d0621285c982a5754c501f4ecb75a58beb5c4a5dfe7b4b65a491d14eca6d25895f7d2795264ec58c288fdb9773664b79818fd170ec6d787d:999a9b9c9d9e9fa0a1a2a3a4a5a7a8a9aaabacadafb0b1b2b3b4b5b6b7b8b9babbbcbdbebfc0c1c2c3c4c5c6c7c8c9cacbcccdcecfd0d1d2d3d4d5d6d7d8d9#dadbdcdddedfe0e1e2e3e4e5e6e7e8e9eaebecedeeeff0f1f2f3f4f5f6f7f8f9fa,5c3d52b283465162830e775b66769cb84eac60ca7c:beb3,7ecf4e958b66666f988897595883656c955c5f8475c997567a:dfde,51c070af7a9863ea7a767ea0739697ed4e4570784e5d915253a965:51e7,81fc8205548e5c31759a97a062d872d975bd5c459a7983ca5c40548077e94e3e6cae805a62d2636e5de851778ddd8e1e952f4ff153e560e770ac526763509e435a1f5026773753777ee26485652b628963985014723589c951b38bc07edd574783cc94a7519b541b5cfb7d:fbfcfdfeff,7e:000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f202122232425262728292a2b2c2d2e2f30313233343536373839#3a3c3d3e3f40424344454648494a4b4c4d4e4f505152535455565758595a5b5c5d,4fca7ae36d5a90e19a8f55805496536154af5f0063e9697751ef6168520a582a52d8574e780d770b5eb761777ce062:5b97,4ea27095800362f770e49760577782db67ef68f578d5989779d158f354b353ef6e34514b523b5ba28bfe80af554357a660735751542d7a7a60505b5463a762a053e362635bc767af54ed7a9f82e691775e9388e4593857ae630e8de880ef57577b774fa95feb5bbd6b3e53217b5072c2684677:ff36,65f751b54e8f76d45cbf7aa58475594e9b4150807e:5e5f606162636465666768696a6b6c6d6e6f707172737475767778797a7b7c7d7e7f8081838485868788898a8b8c8d8e8f909192939495969798999a9c9d9e#aeb4bbbcd6e4ecf9,7f:0a101e37393b3c3d3e3f404143464748494a4b4c4d4e4f5253,998861276e8357646606634656f062:ec69,5ed39614578362c955878721814a8fa3556683b167658d5684dd5a6a680f62e67bee961151706f9c8c3063fd89c861d27f0670c26ee57405699472fc5eca90ce67176d6a635e52b3726280014f6c59e5916a70d96d9d52d24e5096f7956d857e78ca7d2f5121579264c2808b7c7b6cea68f1695e51b7539868a872819ece7bf172f879bb6f137406674e91cc9ca4793c83:8954,540f68174e3d538952b1783e5386522950884f:8bd0,7f:56595b5c5d5e6063646566676b6c6d6f7073757677787a7b7c7d7f8082838485868788898b8d8f9091929395969798999b9ca0a2a3a5a6a8a9aaabacadaeb1#b3b4b5b6b7babbbec0c2c3c4c6c7c8c9cbcdcfd0d1d2d3d6d7d9dadbdcdddee2e3,75e27acb7c926ca596b6529b748354e94fe9805483b28fde95705ec9601c6d9f5e18655b813894fe604b70bc7ec37cae51c968817cb1826f4e248f8691cf667e4eae8c0564a9804a50da759771ce5be58fbd6f664e86648295635ed66599521788c270c852a3730e7433679778f797164e3490bb9cde6dcb51db8d41541d62ce73b283f196f69f8494c34f367f9a51cc707596755cad988653e64ee46e9c740969b4786b998f7559521876246d4167f3516d9f99804b54997b3c7abf7f:e4e7e8eaebecedeff2f4f5f6f7f8f9fafdfeff,80:020708090a0e0f11131a1b1d1e1f2123242b2c2d2e2f303234393a3c3e404144454748494e4f505153555657#595b5c5d5e5f6061626364656667686b6c6d6e6f7072737475767778797a7b7c7d,9686578462e29647697c5a0464027bd36f0f964b82a6536298855e90708963b35364864f9c819e93788c97328d:ef42,9e7f6f5e79845f559646622e9a74541594dd4fa365c55c:6561,7f1586516c2f5f8b73876ee47eff5ce6631b5b6a6ee653754e7163a0756562a18f6e4f264ed16ca67eb68bba841d87ba7f57903b95237ba99aa188f8843d6d1b9a867edc59889ebb739b780186829a:6c82,561b541757cb4e709ea653568fc881097792999286ee6ee1851366fc61626f2b80:7e818285888a8d8e8f909192949597999ea3a6a7a8acb0b3b5b6b8b9bbc5c7c8c9cacbcfd0d1d2d3d4d5d8dfe0e2e3e6eef5f7f9fbfeff,81:000103040507080b#0c1517191b1c1d1f202122232425262728292a2b2d2e3033343537393a3b3c3d3f,8c298292832b76f26c135fd983bd732b8305951a6bdb77db94c6536f830251925e3d8c8c8d384e4873ab679a68859176970971646ca177095a9295416bcf7f8e66275bd059b95a9a95:e8f7,4eec84:0c99,6aac76df9530731b68a65b5f772f919a97617cdc8ff78c1c5f257c7379d889c56ccc871c5bc65e4268c977207ef551:954d,52c95a297f05976282d763cf778485d079d26e3a5e9959998511706d6c1162bf76bf654f60af95fd660e879f9e2394ed54:0d7d,8c2c647881:40414243444547494d4e4f525657585b5c5d5e5f6162636466686a6b6c6f727375767778818384858687898b8c8d8e90929394959697999a9e9fa0a1a2a4a5#a7a9abacadaeafb0b1b2b4b5b6b7b8b9bcbdbebfc4c5c7c8c9cbcdcecfd0d1d2d3,647986116a21819c78e864699b5462b9672b83ab58a89ed86cab6f205bde964c8c0b725f67d062c772614ea959c66bcd589366ae5e5552df6155672876ee776672677a4662ff54:ea50,94a090a35a1c7eb36c164e435976801059485357753796be56ca63208111607c95f96dd65462998151855ae980fd59ae9713502a6ce55c3c62df4f60533f817b90066eba852b62c85e7478be64b5637b5ff55a18917f9e1f5c3f634f80425b7d556e95:4a4d,6d8560a867e072de51dd5b8181:d4d5d6d7d8d9dadbdcdddedfe0e1e2e4e5e6e8e9ebeeeff0f1f2f5f6f7f8f9fafdff,82:030708090a0b0e0f111315161718191a1d2024252627292e323a3c3d3f#404142434546484a4c4d4e5051525354555657595b5c5d5e606162636465666769,62e76cde725b626d94ae7ebd81136d53519c5f04597452aa6012597366968650759f632a61e67cef8bfa54e66b279e256bb485d5545550766ca4556a8db4722c5e156015743662cd6392724c5f986e436d3e65006f5876d878d076fc7554522453db4e535e9e65c180:2ad6,629b5486522870ae888d8dd16ce1547880da57f988f48d54966a914d4f696c9b55b776c6783062a870f96f8e5f6d84ec68da787c7bf781a8670b9e4f636778b0576f7812973962:79ab,528874356bd782:6a6b6c6d71757677787b7c808183858687898c90939495969a9b9ea0a2a3a7b2b5b6babbbcbfc0c2c3c5c6c9d0d6d9dadde2e7e8e9eaecedeef0f2f3f5f6f8#fafcfdfeff,83:000a0b0d1012131618191d1e1f20212223242526292a2e3032373b3d,5564813e75b276ae533975de50fb5c418b6c7bc7504f72479a9798d86f0274e27968648777a562fc98918d2b54c180584e52576a82f9840d5e7351ed74f68bc45c4f57616cfc98875a4678349b448feb7c955256625194fa4ec68386846183e984b257d467345703666e6d668c3166dd7011671f6b3a6816621a59bb4e0351c46f0667d26c8f517668cb59476b6775665d0e81109f5065d779:4841,9a918d775c824e5e4f01542f5951780c56686c148fc45f036c:7de3,8bab639083:3e3f41424445484a4b4c4d4e5355565758595d6270717273747576797a7e7f808182838487888a8b8c8d8f909194959697999a9d9fa1a2a3a4a5a6a7acadae#afb5bbbebfc2c3c4c6c8c9cbcdced0d1d2d3d5d7d9dadbdee2e3e4e6e7e8ebeced,60706d3d7275626694:8ec5,53438fc17b7e4edf8c264e7e9ed494:b1b3,524d6f5c90636d458c3458115d4c6b:2049,67aa545b81547f8c589985375f3a62a26a47953965726084686577a74e544fa85de7979864ac7fd85ced4fcf7a8d520783044e14602f7a8394a64fb54eb279e6743452e482b964d279bd5bdd6c8197528f7b6c22503e537f6e0564ce66746c3060c598778bf75e86743c7a7779cb4e1890b174036c4256da914b6cc58d8b533a86c666f28eaf5c489a716e2083:eeeff3f4f5f6f7fafbfcfeff,84:0002050708090a10121314151617191a1b1e1f20212223292a2b2c2d2e2f30323334353637393a3b3e3f404142434445474849#4a4b4c4d4e4f505253545556585d5e5f606264656667686a6e6f70727477797b7c,53d65a369f8b8da353bb570898a76743919b6cc9516875ca62f372ac52:389d,7f3a7094763853749e4a69b7786e96c088d97fa471:36c3,518967d374e458e4651856b78ba9997662707ed560f970ed58ec4e:c1ba,5fcd97e74efb8ba45203598a7eab62544ecd65e5620e833884c98363878d71946eb65bb97ed2519763c967d480898339881551125b7a59828fb14e736c5d516589258f6f962e854a745e95:10f0,6da682e55f3164926d128428816e9cc3585e8d5b4e0953c184:7d7e7f8081838485868a8d8f90919293949596989a9b9d9e9fa0a2a3a4a5a6a7a8a9aaabacadaeb0b1b3b5b6b7bbbcbec0c2c3c5c6c7c8cbcccecfd2d4d5d7#d8d9dadbdcdee1e2e4e7e8e9eaebedeeeff1f2f3f4f5f6f7f8f9fafbfdfe,85:000102,4f1e6563685155d34e2764149a9a626b5ac2745f82726da968ee50e7838e7802674052396c997eb150bb5565715e7b5b665273ca82eb67495c715220717d886b95ea965564c58d6181b355846c5562477f2e58924f2455468d4f664c4e0a5c1a88f368a2634e7a0d70e7828d52fa97f65c1154e890b57ecd59628d4a86c782:0c0d,8d6664445c0461516d89793e8bbe78377533547b4f388eab6df15a207ec5795e6c885ba15a76751a80be614e6e1758f075:1f25,727253477ef385:030405060708090a0b0d0e0f101214151618191b1c1d1e2022232425262728292a2d2e2f303132333435363e3f404142444546474b4c4d4e4f505152535455#57585a5b5c5d5f60616263656667696a6b6c6d6e6f707173757677787c7d7f8081,770176db526980dc57235e08593172ee65bd6e7f8bd75c388671534177f362fe65f64ec098df86805b9e8bc653f277e24f7f5c4e9a7659cb5f0f793a58eb4e1667ff4e8b62ed8a93901d52bf662f55dc566c90024ed54f8d91ca99706c0f5e0260435ba489c68bd56536624b99965b:88ff,6388552e53d77626517d852c67a268b36b8a62928f9353d482126dd1758f4e668d4e5b70719f85af66:91d9,7f7287009ecd9f205c5e672f8ff06811675f620d7ad658855eb665706f3185:82838688898a8b8c8d8e909192939495969798999a9d9e9fa0a1a2a3a5a6a7a9abacadb1b2b3b4b5b6b8babbbcbdbebfc0c2c3c4c5c6c7c8cacbcccdced1d2#d4d6d7d8d9dadbdddedfe0e1e2e3e5e6e7e8eaebecedeeeff0f1f2f3f4f5f6f7f8,60555237800d6454887075295e05681362f4971c53cc723d8c016c3477617a0e542e77ac987a821c8bf47855671470c165af64955636601d79c153f84e1d6b7b80865bfa55e356db4f:3a3c,99725df3677e80386002988290015b8b8b:bcf5,641c825864de55fd82cf91654fd77d20901f7c9f50f358516eaf5bbf8bc980839178849c7b97867d96:8b8f,7ee59ad3788e5c817a57904296a7795f5b59635f7b0b84d168ad55067f2974107d2295016240584c4ed65b835979585485:f9fafcfdfe,86:0001020304060708090a0b0c0d0e0f10121314151718191a1b1c1d1e1f20212223242526282a2b2c2d2e2f3031323334353637393a3b3d3e3f40#4142434445464748494a4b4c525355565758595b5c5d5f6061636465666768696a,736d631e8e:4b0f,80ce82d462ac53f06cf0915e592a60016c70574d644a8d2a762b6ee9575b6a8075f06f6d8c:2d08,57666bef889278b363a253f970ad6c645858642a580268e0819b55107cd650188eba6dcc8d9f70eb638f6d9b6ed47ee68404684390036dd896768ba85957727985e4817e75bc8a8a68af52548e22951163d098988e44557c4f5366ff568f60d56d9552435c4959296dfb586b75:301c,606c82148146631167618fe2773a8d:f334,94c15e165385542c70c386:6d6f7072737475767778838485868788898e8f90919294969798999a9b9e9fa0a1a2a5a6abadaeb2b3b7b8b9bbbcbdbebfc1c2c3c5c8cccdd2d3d5d6d7dadc#dde0e1e2e3e5e6e7e8eaebeceff5f6f7fafbfcfdff,87:010405060b0c0e0f10111416,6c405ef7505c4ead5ead633a8247901a6850916e77b3540c94dc5f647ae5687663457b527edf75db507762955934900f51f879c37a8156fe5f9290146d825c60571f541051546e4d56e263a89893817f8715892a9000541e5c6f81c062:d658,81319e3596409a:6e7c,692d59a562d3553e631654c786d96d3c5a0374e6889c6b6a59168c4c5f2f6e7e73a9987d4e3870f75b8c7897633d665a769660cb5b9b5a494e0781556c6a738b4ea167897f515f8065fa671b5fd859845a0187:191b1d1f20242627282a2b2c2d2f303233353638393a3c3d404142434445464a4b4d4f505152545556585a5b5c5d5e5f6162666768696a6b6c6d6f71727375#7778797a7f8081848687898a8c8e8f90919294959698999a9b9c9d9ea0a1a2a3a4,5dcd5fae537197e68fdd684556f4552f60df4e3a6f4d7ef482c7840e59d44f:1f2a,5c3e7eac672a851a5473754f80c355829b4f4f4d6e2d8c135c096170536b761f6e29868a658795fb7eb9543b7a337d0a95ee55e17fc174ee631d87176da17a9d621165a1536763e16c835deb545c94a84e4c6c618bec5c4b65e0829c68a754:3e34,6b:cb66,4e9463425348821e4f:0dae,575e620a96fe6664726952:ffa1,609f8bef661471996790897f785277fd6670563b54389521727a87:a5a6a7a9aaaeb0b1b2b4b6b7b8b9bbbcbebfc1c2c3c4c5c7c8c9cccdcecfd0d4d5d6d7d8d9dadcdddedfe1e2e3e4e6e7e8e9ebecedeff0f1f2f3f4f5f6f7f8#fafbfcfdff,88:0001020405060708090b0c0d0e0f101112141718191a1c1d1e1f2023,7a00606f5e0c6089819d591560dc718470ef6eaa6c5072806a8488ad5e2d4e605ab3559c94e36d177cfb9699620f7ec6778e867e5323971e8f9666875ce14fa072ed4e0b53a6590f54136380952851484ed99c9c7ea454b88d248854823795f26d8e5f265acc663e966973:b02e,53bf817a99857fa15baa96:7750,7ebf76f853a2957699997bb189446e584e617fd479658be660f354cd4eab98795df76a6150cf54118c618427785d9704524a54ee56a395006d885bb56dc6665388:2425262728292a2b2c2d2e2f30313334353637383a3b3d3e3f414243464748494a4b4e4f505152535556585a5b5c5d5e5f6066676a6d6f717374757678797a#7b7c80838687898a8c8e8f90919394959798999a9b9d9e9fa0a1a3a5a6a7a8a9aa,5c0f5b5d6821809655787b11654869544e9b6b47874e978b534f631f643a90aa659c80c18c10519968b0537887f961c86c:c4fb,8c225c5185aa82af950c6b238f9b65b05f:fbc3,4fe18845661f8165732960fa51745211578b5f6290a2884c91925e78674f602759d351:44f6,80f853086c7996c4718a4f:11ee,7f9e673d55c5950879c088967ee3589f620c9700865a5618987b5f908bb884c4915753d965ed5e8f755c60647d6e5a7f7e:eaed,8f6955a75ba360ac65cb738488:acaeafb0b2b3b4b5b6b8b9babbbdbebfc0c3c4c7c8cacbcccdcfd0d1d3d6d7dadbdcdddee0e1e6e7e9eaebecedeeeff2f5f6f7fafbfdff,89:0001030405060708#090b0c0d0e0f1114151617181c1d1e1f20222324262728292c2d2e2f3132333537,9009766377297eda9774859b5b667a7496ea884052cb718f5faa65ec8be25bfb9a6f5de16b896c5b8b:adaf,900a8fc5538b62bc9e:262d,54404e2b82bd7259869c5d1688596daf96c554d14e9a8bb6710954bd960970df6df976d04e25781487125ca95ef68a00989c960e708e6cbf594463a9773c884d6f148273583071d5538c781a96c155015f6671305bb48c1a9a8c6b83592e9e2f79e76768626c4f6f75a17f8a6d0b96336c274ef075d2517b68376f3e908081705996747689:38393a3b3c3d3e3f40424345464748494a4b4c4d4e4f505152535455565758595a5b5c5d6061626364656768696a6b6c6d6e6f707172737475767778797a7c#7d7e808284858788898a8b8c8d8e8f909192939495969798999a9b9c9d9e9fa0a1,64475c2790657a918c2359da54ac8200836f898180006930564e8036723791ce51b64e5f987563964e1a53f666f3814b591c6db24e0058f9533b63d694f14f:9d0a,886398905937905779fb4eea80f075916c825b9c59e85f5d69058681501a5df24e5977e34ee5827a6291661390915c794ebf5f7981c69038808475ab4ea688d4610f6bc55fc64e4976ca6ea28b:e3ae,8c0a8bd15f027f:fccc,7ece83:356b,56e06bb797f3963459fb541f94f66deb5bc5996e5c395f15969089:a2a3a4a5a6a7a8a9aaabacadaeafb0b1b2b3b4b5b6b7b8b9babbbcbdbebfc0c3cdd3d4d5d7d8d9dbdddfe0e1e2e4e7e8e9eaecedeef0f1f2f4f5f6f7f8f9fa#fbfcfdfeff,8a:01020304050608090a0b0c0d0e0f101112131415161718191a1b1c1d,537082f16a315a749e705e947f2883b984:2425,836787478fce8d6276c85f719896786c662054df62e54f6381c375c85eb896cd8e0a86f9548f6cf36d8c6c38607f52c775285e7d4f1860a05fe75c24753190ae94c072b96cb96e389149670953:cbf3,4f5191c98bf153c85e7c8fc26de44e8e76c26986865e611a82064f:59de,903e9c7c61096e:1d14,96854e885a3196e84e0e5c7f79b95b878bed7fbd738957df828b90c15401904755bb5cea5fa161086b3272f180b28a:891e1f202122232425262728292a2b2c2d2e2f303132333435363738393a3b3c3d3f4041424344454647494a4b4c4d4e4f505152535455565758595a5b5c5d5e#5f606162636465666768696a6b6c6d6e6f7071727374757677787a7b7c7d7e7f80,6d745bd388d598848c6b9a6d9e336e0a51:a443,57a38881539f63f48f9556ed54585706733f6e907f188fdc82d1613f6028966266f07ea68d:8ac3,94a55cb37ca4670860a6960580184e9190e75300966851418fd08574915d665597f55b55531d78386742683d54c9707e5bb08f7d518d572854b1651266828d:5e43,810f846c906d7cdf51ff85fb67a365e96fa186a48e81566a90207682707671e58d2362e952196cfd8d3c600e589e618e66fe8d60624e55b36e23672d8f678a:81828384858687888b8c8d8e8f9091929495969798999a9b9c9d9e9fa0a1a2a3a4a5a6a7a8a9aaabacadaeafb0b1b2b3b4b5b6b7b8b9babbbcbdbebfc0c1c2#c3c4c5c6c7c8c9cacbcccdcecfd0d1d2d3d4d5d6d7d8d9dadbdcdddedfe0e1e2e3,94e195f87728680569a8548b4e4d70b88bc86458658b5b857a84503a5be877bb6be18a797c986cbe76cf65a98f975d2d5c5586386808536062187ad96e5b7efd6a1f7ae05f706f335f20638c6da867564e085e108d264ed780c07634969c62db662d627e6cbc8d7571677f695146808753ec906e629854f286f08f998005951785178fd96d5973cd659f771f7504782781fb8d1e94884fa6679575b98bca9707632f9547963584b8632377415f8172f04e896014657462ef6b63653f8a:e4e5e6e7e8e9eaebecedeeeff0f1f2f3f4f5f6f7f8f9fafbfcfdfeff,8b:0001020304050608090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f20212223#24252728292a2b2c2d2e2f303132333435363738393a3b3c3d3e3f404142434445,5e2775c790d18bc1829d679d652f5431871877e580a281026c414e4b7ec7804c76f4690d6b966267503c4f84574063076b628dbe53ea65e87eb85fd763:1ab7,81:f3f4,7f6e5e1c5cd95236667a79e97a1a8d28709975d46ede6cbb7a924e2d76c55fe0949f88777ec879cd80bf91cd4ef24f17821f54685dde6d328bcc7ca58f7480985e1a549276b15b99663c9aa473e0682a86db6731732a8b:f8db,90107af970db716e62c477a956314e3b845767f152a986c08d2e94f87b518b:464748494a4b4c4d4e4f505152535455565758595a5b5c5d5e5f6061626364656768696a6b6d6e6f707172737475767778797a7b7c7d7e7f80818283848586#8788898a8b8c8d8e8f909192939495969798999a9b9c9d9e9facb1bbc7d0ea,8c:091e,4f4f6ce8795d9a7b6293722a62fd4e1378168f6c64b08d5a7bc668695e8488c55986649e58ee72b6690e95258ffd8d5857607f008c0651c6634962d95353684c74228301914c55447740707c6d4a517954a88d4459ff6ecb6dc45b5c7d2b4ed47c7d6ed35b5081ea6e0d5b579b0368d58e2a5b977efc603b7eb590b98d70594f63cd79df8db3535265cf79568bc5963b7ec494bb7e825634918967007f6a5c0a907566285de64f5067de505a4f5c57505e:a7#3$,8c:38393a3b3c3d3e3f4042434445484a4b4d4e4f5051525354565758595b5c5d5e5f60636465666768696c6d6e6f707172747576777b7c7d7e7f808183848687#888b8d8e8f90919293959697999a9b9c9d9e9fa0a1a2a3a4a5a6a7a8a9aaabacad,4e:8d0c,51404e105eff53454e:15981e,9b325b6c56694e2879ba4e3f53154e47592d723b536e6c1056df80e499976bd3777e9f174e:369f,9f104e:5c6993,82885b5b556c560f4ec453:8d9da3a5ae,97658d5d53:1af5262e3e,8d5c53:6663,52:02080e2d333f404c5e615c,84af52:7d82819093,51827f544e:bbc3c9c2e8e1ebde,4f1b4ef34f:2264,4ef54f:2527092b5e67,65384f:5a5d,8c:aeafb0b1b2b3b4b5b6b7b8b9babbbcbdbebfc0c1c2c3c4c5c6c7c8c9cacbcccdcecfd0d1d2d3d4d5d6d7d8d9dadbdcdddedfe0e1e2e3e4e5e6e7e8e9eaebec#edeeeff0f1f2f3f4f5f6f7f8f9fafbfcfdfeff,8d:000102030405060708090a0b0c0d,4f:5f57323d76749189838f7e7baa7cac94e6e8eac5dae3dcd1dff8,50:294c,4ff350:2c0f2e2d,4ffe50:1c0c25287e4355484e6c7ba5a7a9bad6,510650:edece6ee,51:070b,4edd6c3d4f:5865ce,9fa06c467c74516e5dfd9ec999985181591452f9530d8a07531051eb591951554ea051564eb388:6ea4,4eb5811488d279805b3488037fb851:abb1bdbc,8d:0e0f101112131415161718191a1b1c205152575f6568696a6c6e6f717278797a7b7c7d7e7f808283868788898c8d8e8f90929395969798999a9b9c9d9ea0a1#a2a4a5a6a7a8a9aaabacadaeafb0b2b6b7b9bbbdc0c1c2c5c7c8c9cacdd0d2d3d4,51:c796a2a5,8b:a0a6a7aab4b5b7c2c3cbcfced2d3d4d6d8d9dcdfe0e4e8e9eef0f3f6f9fcff,8c:000204070c0f1112141516191b181d1f202125272a2b2e2f32333536,53:697a,96:1d2221312a3d3c4249545f676c7274888d97b0,90:979b9d99aca1b4b3b6ba,8d:d5d8d9dce0e1e2e5e6e7e9edeef0f1f2f4f6fcfeff,8e:00010203040607080b0d0e1011121315161718191a1b1c202124252627282b2d303233343637383b3c3e#3f4345464c4d4e4f505354555657585a5b5c5d5e5f60616263646567686a6b6e71,90:b8b0cfc5bed0c4c7d3e6e2dcd7dbebeffe,91:04221e23312f394346,520d594252:a2acadbe,54ff52:d0d6f0,53df71ee77cd5ef451:f5fc,9b2f53b65f01755a5def57:4ca9a1,58:7ebcc5d1,57:292c2a33392e2f5c3b4269856b867c7b686d7673ada48cb2cfa7b493a0d5d8dad9d2b8f4eff8e4dd,8e:73757778797a7b7d7e808283848688898a8b8c8d8e91929395969798999a9b9d9fa0a1a2a3a4a5a6a7a8a9aaadaeb0b1b3b4b5b6b7b8b9bbbcbdbebfc0c1c2#c3c4c5c6c7c8c9cacbcccdcfd0d1d2d3d4d5d6d7d8d9dadbdcdddedfe0e1e2e3e4,58:0b0d,57:fded,58:001e194420656c81899a80,99a89f1961ff82:797d7f8f8aa8848e919799abb8beb0c8cae398b7aecbccc1a9b4a1aa9fc4cea4e1,830982:f7e4,83:0f07,82:dcf4d2d8,830c82:fbd3,83:111a061415,82:e0d5,83:1c515b5c08923c34319b5e2f4f47435f4017602d3a336665,8e:e5e6e7e8e9eaebecedeeeff0f1f2f3f4f5f6f7f8f9fafbfcfdfeff,8f:000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f20212223#2425262728292a2b2c2d2e2f303132333435363738393a3b3c3d3e3f4041424344,83:681b696c6a6d6eb078b3b4a0aa939c857cb6a97db87b989ea8babcc1,840183:e5d8,580784:180b,83:ddfdd6,84:1c381106,83:d4df,84:0f03,83:f8f9eac5c0,842683:f0e1,84:5c515a597387887a89783c4669768c8e316dc1cdd0e6bdd3cabfbae0a1b9b497e5e3,850c750d853884f085:391f3a,8f:45464748494a4b4c4d4e4f505152535455565758595a5b5c5d5e5f6061626364656a808c929da0a1a2a4a5a6a7aaacadaeafb2b3b4b5b7b8babbbcbfc0c3c6#c9cacbcccdcfd2d6d7dae0e1e3e7eceff1f2f4f5f6fafbfcfeff,90:07080c0e131518,85:563b,84:fffc,85:594868645e7a,77a285:43727ba4a8878f79ae9c85b9b7b0d3c1dcff,86:270529163c,5efe5f0859:3c41,803759:555a58,530f5c:22252c34,62:4c6a9fbbcadad7ee,632262f663:394b43adf6717a8eb46dac8a69aebcf2f8e0ffc4dece,645263:c6be,64:45410b1b200c26215e846d96,90:191c2324252728292a2b2c303132333437393a3d3f4043454648494a4b4c4e545556595a5c5d5e5f6061646667696a6b6c6f70717273767778797a7b7c7e81#84858687898a8c8d8e8f90929496989a9c9e9fa0a4a5a7a8a9abadb2b7bcbdbfc0,64:7ab7b899bac0d0d7e4e2,65:09252e,5f:0bd2,75195f1153:5ff1fde9e8fb,54:1216064b5253545643215759233282947771649a9b8476669dd0adc2b4d2a7a6d3d472a3d5bbbfccd9dadca9aaa4ddcfde,551b54e7552054fd551454f355:22230f11272a678fb5496d41553f503c,90:c2c3c6c8c9cbcccdd2d4d5d6d8d9dadedfe0e3e4e5e9eaeceef0f1f2f3f5f6f7f9fafbfcff,91:00010305060708090a0b0c0d0e0f1011121314151617181a1b1c#1d1f20212425262728292a2b2c2d2e30323334353637383a3b3c3d3e3f40414244,55:375675767733305c8bd283b1b988819f7ed6917bdfbdbe9499eaf7c9,561f55:d1ebecd4e6ddc4efe5f2f3cccde8f5e4,8f9456:1e080c012423,55fe56:00272d5839572c4d62595c4c548664716b7b7c8593afd4d7dde1f5ebf9ff,57:040a091c,5e:0f191411313b3c,91:454748515354555658595b5c5f606667686b6d737a7b7c808182838486888a8e8f939495969798999c9d9e9fa0a1a4a5a6a7a8a9abacb0b1b2b3b6b7b8b9bb#bcbdbebfc0c1c2c3c4c5c6c8cbd0d2d3d4d5d6d7d8d9dadbdddedfe0e1e2e3e4e5,5e:3744545b5e61,5c:8c7a8d9096889899919a9cb5a2bdacabb1a3c1b7c4d2e4cbe5,5d:020327262e241e061b583e343d6c5b6f5d6b4b4a697482999d,8c735d:b7c5,5f:73778287898c95999ca8adb5bc,88625f6172:adb0b4b7b8c3c1cecdd2e8efe9f2f4f7,730172f3730372fa91:e6e7e8e9eaebecedeeeff0f1f2f3f4f5f6f7f8f9fafbfcfdfeff,92:000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f2021222324#25262728292a2b2c2d2e2f303132333435363738393a3b3c3d3e3f404142434445,72fb73:1713210a1e1d152239252c3831504d57606c6f7e,821b592598e759:2402,99:636768696a6b6c74777d8084878a8d9091939495,5e:80918b96a5a0b9b5beb3,8d535e:d2d1dbe8ea,81ba5f:c4c9d6cf,60035fee60045f:e1e4fe,60:0506,5f:eaedf8,60:1935261b0f0d292b0a3f2178797b7a42,92:464748494a4b4c4d4e4f505152535455565758595a5b5c5d5e5f606162636465666768696a6b6c6d6e6f7071727375767778797a7b7c7d7e7f808182838485#868788898a8b8c8d8f909192939495969798999a9b9c9d9e9fa0a1a2a3a4a5a6a7,60:6a7d969aad9d83928c9becbbb1ddd8c6dab4,61:20261523,60f461:000e2b4a75ac94a7b7d4f5,5fdd96b395:e9ebf1f3f5f6fcfe,96:030406080a0b0c0d0f12151617191a,4e2c723f62156c:35545c4aa38590948c6869747686a9d0d4adf7f8f1d7b2e0d6faebeeb1d3effe,92:a8a9aaabacadafb0b1b2b3b4b5b6b7b8b9babbbcbdbebfc0c1c2c3c4c5c6c7c9cacbcccdcecfd0d1d2d3d4d5d6d7d8d9dadbdcdddedfe0e1e2e3e4e5e6e7e8#e9eaebecedeeeff0f1f2f3f4f5f6f7f8f9fafbfcfdfeff,93:00010203040506070809,6d:39270c43480704190e2b4d2e351a4f525433916f9ea05e93945c607c63,6e1a6d:c7c5de,6e0e6d:bfe0,6e116d:e6ddd9,6e166dab6e0c6dae6e:2b6e4e6bb25f865354322544dfb198e0,6f2d6e:e2a5a7bdbbb7d7b4cf8fc29f,6f:6246472415,6ef96f:2f364b742a0929898d8c78727c7ad1,93:0a0b0c0d0e0f101112131415161718191a1b1c1d1e1f202122232425262728292a2b2c2d2e2f303132333435363738393a3b3c3d3f40414243444546474849#4a4b4c4d4e4f505152535455565758595a5b5c5d5e5f606162636465666768696b,6f:c9a7b9b6c2e1eedee0ef,70:1a231b39354f5e,5b:80849593a5b8,752f9a9e64345b:e4ee,89305bf08e478b078f:b6d3d5e5eee4e9e6f3e8,90:05040b26110d162135362d2f445152506858625b,66b990:747d8288838b,5f:50575658,5c3b54ab5c:5059,5b715c:6366,7fbc5f:2a292d,82745f3c9b3b5c6e59:81838da9aaa3,93:6c6d6e6f707172737475767778797a7b7c7d7e7f808182838485868788898a8b8c8d8e909192939495969798999a9b9c9d9e9fa0a1a2a3a4a5a6a7a8a9aaab#acadaeafb0b1b2b3b4b5b6b7b8b9babbbcbdbebfc0c1c2c3c4c5c6c7c8c9cbcccd,59:97caab9ea4d2b2afd7be,5a:0506,59dd5a0859:e3d8f9,5a:0c09323411231340674a553c6275,80ec5a:aa9b777abeebb2d2d4b8e0e3f1d6e6d8dc,5b:091716323740,5c:151c,5b:5a6573515362,9a:7577787a7f7d808185888a90929396989b9c9d9fa0a2a3a5a7,7e:9fa1a3a5a8a9,93:cecfd0d1d2d3d4d5d7d8d9dadbdcdddedfe0e1e2e3e4e5e6e7e8e9eaebecedeeeff0f1f2f3f4f5f6f7f8f9fafbfcfdfeff,94:000102030405060708090a0b0c0d#0e0f101112131415161718191a1b1c1d1e1f202122232425262728292a2b2c2d2e,7e:adb0bec0c1c2c9cbccd0d4d7dbe0e1e8ebeeeff1f2,7f0d7e:f6fafbfe,7f:01020307080b0c0f111217191c1b1f212223242526272a2b2c2d2f3031323335,5e7a757f5ddb753e909573:8e91aea29fcfc2d1b7b3c0c9c8e5d9,987c740a73:e9e7debaf2,74:0f2a5b262528302e2c,94:2f303132333435363738393a3b3c3d3f404142434445464748494a4b4c4d4e4f505152535455565758595a5b5c5d5e5f606162636465666768696a6c6d6e6f#707172737475767778797a7b7c7d7e7f8081828384919698c7cfd3d4dae6fb,95:1c20,74:1b1a415c575559776d7e9c8e8081878b9ea8a990a7d2ba,97:eaebec,67:4c535e4869a5876a7398a775a89ead8b777cf0,680967d8680a67:e9b0,680c67:d9b5dab3dd,680067:c3b8e2,680e67:c1fd,68:323360614e624464831d55664167403e4a4929b58f7477936bc2,696e68fc69:1f20,68f995:27333d43484b555a606e74757778797a7b7c7d7e808182838485868788898a8b8c8d8e8f909192939495969798999a9b9c9d9e9fa0a1a2a3a4a5a6a7a8a9aa#abacadaeafb0b1b2b3b4b5b6b7b8b9babbbcbdbebfc0c1c2c3c4c5c6c7c8c9cacb,692468f069:0b0157,68e369:10713960425d846b80987834cc8788ce896663799ba7bbabadd4b1c1cadf95e08dff,6a2f69ed6a:171865,69f26a:443ea0505b358e793d28587c9190a997ab,73:3752,6b:8182878492938d9a9ba1aa,8f:6b6d71727375767877797a7c7e818284878b,95:cccdcecfd0d1d2d3d4d5d6d7d8d9dadbdcdddedfe0e1e2e3e4e5e6e7ecff,96:0713181b1e20232425262728292b2c2d2f303738393a3e41434a4e4f5152535657#58595a5c5d5e606365666b6d6e6f70717378797a7b7c7d7e7f808182838487898a,8f:8d8e8f989a,8ece62:0b171b1f222125242c,81e774:eff4ff,75:0f1113,65:34eeeff0,66:0a19,677266:031500,708566:f71d34313635,800666:5f54414f56615777848ca79dbedbdce6e9,8d:3233363b3d4045464849474d5559,89:c7cacbcccecfd0d1,72:6e9f5d666f7e7f848b8d8f92,63:0832b0,96:8c8e91929395969a9b9d9e9fa0a1a2a3a4a5a6a8a9aaabacadaeafb1b2b4b5b7b8babbbfc2c3c8cacbd0d1d3d4d6d7d8d9dadbdcdddedfe1e2e3e4e5e6e7eb#ecedeef0f1f2f4f5f8fafbfcfdff,97:0203050a0b0c10111214151718191a1b1d1f20,64:3fd8,80046b:eaf3fdf5f9,6c:0507060d1518191a2129242a32,65:35556b,72:4d525630,8662521680:9f9c93bc,670a80:bdb1abadb4b7e7e8e9eadbc2c4d9cdd7,671080:ddebf1f4ed,81:0d0e,80:f2fc,671581128c5a81:361e2c1832484c5374595a7160697c7d6d67,584d5ab581:888291,6ed581:a3aacc,672681:cabb,97:2122232425262728292b2c2e2f3133343536373a3b3c3d3f404142434445464748494a4b4c4d4e4f5051545557585a5c5d5f63646667686a6b6c6d6e6f7071#72757778797a7b7d7e7f8081828384868788898a8c8e8f9093959697999a9b9c9d,81:c1a6,6b:243739434659,98:d1d2d3d5d9da,6bb35f406bc289f365909f5165:93bcc6c4c3ccced2d6,70:809c969dbbc0b7abb1e8ca,71:1013162f31735c6845724a787a98b3b5a8a0e0d4e7f9,72:1d28,706c71:1866b9,62:3e3d434849,79:3b4046495b5c535a6257606f677a858a9aa7b3,5f:d1d0,97:9e9fa1a2a4a5a6a7a8a9aaacaeb0b1b3b5b6b7b8b9babbbcbdbebfc0c1c2c3c4c5c6c7c8c9cacbcccdcecfd0d1d2d3d4d5d6d7d8d9dadbdcdddedfe0e1e2e3#e4e5e8eeeff0f1f2f4f7f8f9fafbfcfdfeff,98:000102030405060708090a0b0c0d0e,60:3c5d5a67415963ab,61:060d5da99dcbd1,620680:807f,6c:93f6,6dfc77:f6f8,78:0009171811,65ab78:2d1c1d393a3b1f3c252c23294e6d56572650474c6a9b939a879ca1a3b2b9a5d4d9c9ecf2,790578f479:13241e34,9f9b9e:f9fbfc,76f177:040d,76f977:07081a22192d263538505147435a68,98:0f101112131415161718191a1b1c1d1e1f202122232425262728292a2b2c2d2e2f303132333435363738393a3b3c3d3e3f404142434445464748494a4b4c4d#4e4f505152535455565758595a5b5c5d5e5f606162636465666768696a6b6c6d6e,77:62657f8d7d808c919fa0b0b5bd,75:3a404e4b485b727983,7f:58615f,8a487f:68747179817e,76:cde5,883294:8586878b8a8c8d8f909497959a9b9ca3a4abaaadacafb0b2b4b6b7b8b9babcbdbfc4c8c9cacbcccdced0d1d2d5d6d7d9d8dbdedfe0e2e4e5e7e8ea,98:6f70717273748b8e929599a3a8a9aaabacadaeafb0b1b2b3b4b5b6b7b8b9babbbcbdbebfc0c1c2c3c4c5c6c7c8c9cacbcccdcfd0d4d6d7dbdcdde0e1e2e3e4#e5e6e9eaebecedeeeff0f1f2f3f4f5f6f7f8f9fafbfcfdfeff,99:0001020304050607,94:e9ebeeeff3f4f5f7f9fcfdff,95:03020607090a0d0e0f1213141516181b1d1e1f222a2b292c3132343637383c3e3f4235444546494c4e4f525354565758595b5e5f5d61626465666768696a6b6c6f7172733a,77:e7ec,96c979:d5ede3eb,7a065d477a:03021e14,99:08090a0b0c0e0f1112131415161718191a1b1c1d1e1f202122232425262728292a2b2c2d2f303132333435363738393a3b3c3d3e3f40414243444546474849#4a4b4c4d4e4f50515253565758595a5b5c5d5e5f60616264667378797b7e828389,7a:393751,9ecf99a57a7076:888e9399a4,74:dee0,752c9e:202228292a2b2c3231363837393a3e414244464748494b4c4e5155575a5b5c5e63666768696a6b6c716d73,75:929496a09daca3b3b4b8c4b1b0c3c2d6cde3e8e6e4ebe7,760375:f1fcff,76:1000050c170a25181519,99:8c8e9a9b9c9d9e9fa0a1a2a3a4a6a7a9aaabacadaeafb0b1b2b3b4b5b6b7b8b9babbbcbdbebfc0c1c2c3c4c5c6c7c8c9cacbcccdcecfd0d1d2d3d4d5d6d7d8#d9dadbdcdddedfe0e1e2e3e4e5e6e7e8e9eaebecedeeeff0f1f2f3f4f5f6f7f8f9,76:1b3c2220402d303f35433e334d5e545c566b6f,7fca7a:e6787980868895a6a0aca8adb3,88:6469727d7f82a2c6b7bcc9e2cee3e5f1,891a88:fce8fef0,89:2119131b0a342b3641667b,758b80e576:b2b4,77dc80:1214161c20222526272928310b3543464d526971,898398:788083,99:fafbfcfdfeff,9a:000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f202122232425262728292a2b2c2d2e2f303132333435363738#393a3b3c3d3e3f404142434445464748494a4b4c4d4e4f50515253545556575859,98:898c8d8f949a9b9e9fa1a2a5a6,86:4d546c6e7f7a7c7ba88d8bac9da7a3aa93a9b6c4b5ceb0bab1afc9cfb4e9f1f2edf3d0,871386:def4dfd8d1,87:0307,86f887:080a0d09233b1e252e1a3e48343129373f82227d7e7b60704c6e8b53637c64596593afa8d2,9a:5a5b5c5d5e5f606162636465666768696a6b7283898d8e949599a6a9aaabacadaeafb2b3b4b5b9bbbdbebfc3c4c6c7c8c9cacdcecfd0d2d4d5d6d7d9dadbdc#dddee0e2e3e4e5e7e8e9eaeceef0f1f2f3f4f5f6f7f8fafcfdfeff,9b:000102040506,87:c68885ad9783abe5acb5b3cbd3bdd1c0cadbeae0ee,88:1613,87fe88:0a1b21393c,7f:36424445,82107a:fafd,7b:080304150a2b0f47382a192e31202524333e1e585a45754c5d606e7b62727190a6a7b8ac9da885aa9ca2abb4d1c1ccdddae5e6ea,7c0c7b:fefc,7c:0f160b,9b:07090a0b0c0d0e1011121415161718191a1b1c1d1e2021222425262728292a2b2c2d2e3031333435363738393a3d3e3f40464a4b4c4e50525355565758595a#5b5c5d5e5f606162636465666768696a6b6c6d6e6f707172737475767778797a7b,7c:1f2a26384140,81fe82:010204,81ec884482:2122232d2f282b383b33343e44494b4f5a5f68,88:7e8588d8df,895e7f:9d9fa7afb0b2,7c7c65497c:919d9c9ea2b2bcbdc1c7cccdc8c5d7e8,826e66a87f:bfced5e5e1e6e9eef3,7cf87d:77a6ae,7e:479b,9e:b8b4,8d:73849491b1676d,8c:4749,91:4a504e4f64,9b:7c7d7e7f808182838485868788898a8b8c8d8e8f909192939495969798999a9b9c9d9e9fa0a1a2a3a4a5a6a7a8a9aaabacadaeafb0b1b2b3b4b5b6b7b8b9ba#bbbcbdbebfc0c1c2c3c4c5c6c7c8c9cacbcccdcecfd0d1d2d3d4d5d6d7d8d9dadb,91:626170696f7d7e7274798c85908d91a2a3aaadaeafb5b4ba,8c559e7e8d:b8eb,8e:055969,8d:b5bfbcbac4d6d7dadececfdbc6ecf7f8e3f9fbe4,8e098dfd8e:141d1f2c2e232f3a4039353d3149414251524a70767c6f74858f94909c9e,8c:78828a859894,659b89:d6dedadc,9b:dcdddedfe0e1e2e3e4e5e6e7e8e9eaebecedeeeff0f1f2f3f4f5f6f7f8f9fafbfcfdfeff,9c:000102030405060708090a0b0c0d0e0f101112131415161718191a#1b1c1d1e1f202122232425262728292a2b2c2d2e2f303132333435363738393a3b,89:e5ebef,8a3e8b26975396:e9f3ef,97:0601080f0e2a2d303e,9f:808385868788898a8c,9efe9f:0b0d,96:b9bcbdced2,77bf96e092:8eaec8,93:3e6aca8f,94:3e6b,9c:7f8285868788,7a239c:8b8e90919294959a9b9e9fa0a1a2a3a5a6a7a8a9abadaeb0b1b2b3b4b5b6b7babbbcbdc4c5c6c7cacb3c3d3e3f404142434445464748494a4b4c4d4e4f505152535455565758595a5b5c5d5e5f606162636465666768696a6b6c6d6e6f707172737475767778797a#7b7d7e808384898a8c8f93969798999daaacafb9bebfc0c1c2c8c9d1d2dadbe0e1cccdcecfd0d3d4d5d7d8d9dcdddfe2,97:7c85919294afaba3b2b4,9a:b1b0b7,9e589a:b6babcc1c0c5c2cbccd1,9b:45434749484d51,98e899:0d2e5554,9a:dfe1e6efebfbedf9,9b:080f131f23,9e:bdbe,7e3b9e:8287888b92,93d69e:9d9fdbdcdde0dfe2e9e7e5eaef,9f:222c2f39373d3e44,9c:e3e4e5e6e7e8e9eaebecedeeeff0f1f2f3f4f5f6f7f8f9fafbfcfdfeff,9d:000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f2021#22232425262728292a2b2c2d2e2f303132333435363738393a3b3c3d3e3f404142#92$434445464748494a4b4c4d4e4f505152535455565758595a5b5c5d5e5f606162636465666768696a6b6c6d6e6f707172737475767778797a7b7c7d7e7f8081#82838485868788898a8b8c8d8e8f909192939495969798999a9b9c9d9e9fa0a1a2#92$a3a4a5a6a7a8a9aaabacadaeafb0b1b2b3b4b5b6b7b8b9babbbcbdbebfc0c1c2c3c4c5c6c7c8c9cacbcccdcecfd0d1d2d3d4d5d6d7d8d9dadbdcdddedfe0e1#e2e3e4e5e6e7e8e9eaebecedeeeff0f1f2f3f4f5f6f7f8f9fafbfcfdfeff,9e:000102#92$030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e24272e30343b3c404d5052535456595d5f606162656e6f727475767778797a7b7c7d80#8183848586898a8c8d8e8f90919495969798999a9b9c9ea0a1a2a3a4a5a7a8a9aa#92$abacadaeafb0b1b2b3b5b6b7b9babcbfc0c1c2c3c5c6c7c8cacbccd0d2d3d5d6d7d9dadee1e3e4e6e8ebecedeef0f1f2f3f4f5f6f7f8fafdff,9f:000102030405#060708090a0c0f1112141516181a1b1c1d1e1f21232425262728292a2b2d2e3031#92$3233343536383a3c3f4041424345464748494a4b4c4d4e4f52535455565758595a5b5c5d5e5f606162636465666768696a6b6c6d6e6f707172737475767778#797a7b7c7d7e81828d8e8f9091929394959697989c9d9ea1a2a3a4a5,f9:2c7995e7f1#92$,fa:0c0d0e0f111314181f20212324272829,e8:15161718191a1b1c1d1e1f202122232425262728292a2b2c2d2e2f303132333435363738393a3b3c3d3e3f40414243#4445464748494a4b4c4d4e4f505152535455565758595a5b5c5d5e5f6061626364"), U2Ghash = {}, G2Uhash = {};
  !(function(data2) {
    var k3 = 0;
    data2 = data2.match(/..../g);
    for (var i2 = 129; i2 <= 254; i2++) {
      for (var j2 = 64; j2 <= 254; j2++) {
        U2Ghash[data2[k3++]] = ("%" + i2.toString(16) + "%" + j2.toString(16)).toUpperCase();
      }
    }
    for (var key2 in U2Ghash) {
      G2Uhash[U2Ghash[key2]] = key2;
    }
  })(data);
  function isAscii(unicode) {
    return unicode == 8364 || unicode <= 127 && unicode >= 0;
  }
  return {
    encode: function(str) {
      return str.replace(/./g, function(a2) {
        var code2 = a2.charCodeAt(0);
        if (isAscii(code2)) {
          return encodeURIComponent(a2);
        } else {
          var key2 = code2.toString(16);
          if (key2.length != 4) key2 = ("000" + key2).match(/....$/)[0];
          return U2Ghash[key2] || a2;
        }
      });
    },
    decode: function(str) {
      return str.replace(/%[0-9A-F]{2}%[0-9A-F]{2}/g, function(a2) {
        if (a2 in G2Uhash) {
          return String.fromCharCode("0x" + G2Uhash[a2]);
        } else {
          return a2;
        }
      }).replace(/%[\w]{2}/g, function(a2) {
        return decodeURIComponent(a2);
      });
    }
  };
}

// lib/json5.js
var JSON5 = {
  parse(s2) {
    try {
      return JSON.parse(s2);
    } catch (e9) {
      const relaxed = String(s2).replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/,\s*([}\]])/g, "$1").replace(/'([^']*)'(\s*:)/g, '"$1"$2').replace(/([{,]\s*)([A-Za-z_$][\w$]*)\s*:/g, '$1"$2":');
      return JSON.parse(relaxed);
    }
  },
  stringify: (v3) => JSON.stringify(v3)
};
globalThis.JSON5 = JSON5;

// lib/jinja.js
var jinja2 = {
  render(tpl, obj) {
    return String(tpl == null ? "" : tpl).replace(/\{\{\s*([\w.$]+)\s*\}\}/g, (m2, k3) => {
      const v3 = k3.split(".").reduce((o2, p3) => o2 == null ? void 0 : o2[p3], obj);
      return v3 == null ? "" : String(v3);
    });
  }
};
globalThis.jinja = jinja2;

// lib/drpy2.min.js
var _jinja2 = Eh.jinja2;
Eh.jinja2 = function(template, obj) {
  try {
    return jinja.render(template, obj);
  } catch (e9) {
    console.log("\u65B0\u7684jinja2\u5E93\u6E32\u67D3\u5931\u8D25,\u6362\u56DE\u539F\u59CBcheerio:" + e9.message);
    return _jinja2(template, obj);
  }
};
function init_test() {
  console.log("init_test_start");
  console.log("\u5F53\u524D\u7248\u672C\u53F7:" + VERSION);
  console.log("\u672C\u5730\u4EE3\u7406\u5730\u5740:" + getProxyUrl());
  console.log(RKEY);
  console.log(JSON.stringify(rule));
  console.log("init_test_end");
}
function ocr_demo_test() {
  let img_base64 = `iVBORw0KGgoAAAANSUhEUgAAAIAAAAAoBAMAAADEX+97AAAAG1BMVEXz+/4thQTa7N6QwIFFkyNeokKozqDB3b93sWHFR+MEAAAACXBIWXMAAA7EAAAOxAGVKw4bAAABN0lEQVRIie2TQU+DQBCFt9vScvQpxR4xrcSjJCZ67JDGXsX+AdR4B3vpsSYm/m2HXaRLmuySepR3Gdidb/btDAjRq5dT96eCMlfBuzi1QLZUoZy2yz5sOvI+9iomaPEZ6nWnEtxqIyiM1RcAy44GNDhBXUjot/VVNweV1ah68FqWRyjKIOqAcyYF6rGcmpYnHzGt3fycNoMw0d3/THFu7hFSJ/8OXO6iTM8/KSg09obAzIHLO250LgQ0txOZSfgrV4Exdw98uGycJ0ErAeExZGhOmFHV9zHO6qVSj0MpLq7xZON56o++MjlsEgfVhbQWWME+xQX7J4V6zfi9A1Ly9rP1BvEXp+BbVJ/M77n+wfOIDVp51pZ4iBxvmj9AGrtvry6emwfKnVkW+ZRKd5ZNMvob36vXP9YPDmQki8QiCFAAAAAASUVORK5CYII=`;
  OcrApi.api = OCR_API;
  let code2 = OcrApi.classification(img_base64);
  log("\u6D4B\u8BD5\u9A8C\u8BC1\u7801\u56FE\u7247\u7684ocr\u8BC6\u522B\u7ED3\u679C\u4E3A:" + code2);
}
function rsa_demo_test() {
  let t12 = (/* @__PURE__ */ new Date()).getTime();
  let pkcs1_public = `
-----BEGIN RSA PUBLIC KEY-----
MEgCQQCrI0pQ/ERRpJ3Ou190XJedFq846nDYP52rOtXyDxlFK5D3p6JJu2RwsKwy
lsQ9xY0xYPpRZUZKMEeR7e9gmRNLAgMBAAE=
-----END RSA PUBLIC KEY-----
`.trim();
  let pkcs1_public_pem = `
MEgCQQCrI0pQ/ERRpJ3Ou190XJedFq846nDYP52rOtXyDxlFK5D3p6JJu2RwsKwy
lsQ9xY0xYPpRZUZKMEeR7e9gmRNLAgMBAAE=
`.trim();
  let pkcs8_public = `
-----BEGIN PUBLIC KEY-----
MFwwDQYJKoZIhvcNAQEBBQADSwAwSAJBAKsjSlD8RFGknc67X3Rcl50WrzjqcNg/
nas61fIPGUUrkPenokm7ZHCwrDKWxD3FjTFg+lFlRkowR5Ht72CZE0sCAwEAAQ==
-----END PUBLIC KEY-----`.trim();
  let pkcs8_public_pem = `
MFwwDQYJKoZIhvcNAQEBBQADSwAwSAJBAKsjSlD8RFGknc67X3Rcl50WrzjqcNg/
nas61fIPGUUrkPenokm7ZHCwrDKWxD3FjTFg+lFlRkowR5Ht72CZE0sCAwEAAQ==
`.trim();
  let pkcs1_private = `
-----BEGIN RSA PRIVATE KEY-----
MIIBOAIBAAJBAKsjSlD8RFGknc67X3Rcl50WrzjqcNg/nas61fIPGUUrkPenokm7
ZHCwrDKWxD3FjTFg+lFlRkowR5Ht72CZE0sCAwEAAQI/b6OV1z65UokQaMvSeRXt
0Yv6wiYtduQI9qpq5nzy/ytaqsbBfClNTi/HifKPKxlRouWFkc518EQI8LBxoarJ
AiEA4DaONMplV8PQNa3TKn2F+SDEvLOCjdL0kHKdN90Ti28CIQDDZnTBaHgZwZbA
hS7Bbf5yvwjWMhO6Y7l04/Qm7R+35QIgPuQuqXIoUSD080mp1N5WyRW++atksIF+
5lGv9e6GP/MCICnj8y/rl6Pd7tXDN6zcSeqLrfdNsREKhB3dKOCXgW9JAiAFYtFS
EJNBXVRTK42SNsZ2hJ/9xLwOwnH2epT8Q43s3Q==
-----END RSA PRIVATE KEY-----
`.trim();
  let pkcs8_private = `
-----BEGIN PRIVATE KEY-----
MIIBUgIBADANBgkqhkiG9w0BAQEFAASCATwwggE4AgEAAkEAqyNKUPxEUaSdzrtf
dFyXnRavOOpw2D+dqzrV8g8ZRSuQ96eiSbtkcLCsMpbEPcWNMWD6UWVGSjBHke3v
YJkTSwIDAQABAj9vo5XXPrlSiRBoy9J5Fe3Ri/rCJi125Aj2qmrmfPL/K1qqxsF8
KU1OL8eJ8o8rGVGi5YWRznXwRAjwsHGhqskCIQDgNo40ymVXw9A1rdMqfYX5IMS8
s4KN0vSQcp033ROLbwIhAMNmdMFoeBnBlsCFLsFt/nK/CNYyE7pjuXTj9CbtH7fl
AiA+5C6pcihRIPTzSanU3lbJFb75q2SwgX7mUa/17oY/8wIgKePzL+uXo93u1cM3
rNxJ6out902xEQqEHd0o4JeBb0kCIAVi0VIQk0FdVFMrjZI2xnaEn/3EvA7CcfZ6
lPxDjezd
-----END PRIVATE KEY-----
`.trim();
  let data = `
NodeRsa
\u8FD9\u662Fnode-rsa \u73B0\u5728\u4FEE\u6539\u96C6\u6210\u5728drpy\u91CC\u4F7F\u7528`.trim();
  let encryptedWithPublic = NODERSA.encryptRSAWithPublicKey(data, pkcs1_public, { outputEncoding: "base64", options: { environment: "browser", encryptionScheme: "pkcs1_oaep" } });
  console.log("\u516C\u94A5\u52A0\u5BC6");
  console.log(encryptedWithPublic);
  let decryptedWithPrivate = NODERSA.decryptRSAWithPrivateKey(encryptedWithPublic, pkcs1_private, { options: { environment: "browser", encryptionScheme: "pkcs1_oaep" } });
  console.log("\u79C1\u94A5\u89E3\u5BC6");
  console.log(decryptedWithPrivate);
  let pkcs1_sha256_sign = NODERSA.sign("1", pkcs1_private, { outputEncoding: "base64", options: { environment: "browser", encryptionScheme: "pkcs1", signingScheme: "pkcs1-sha256" } });
  console.log("pkcs1_sha256_sign");
  console.log(pkcs1_sha256_sign);
  let pkcs1_sha256_sign_verify = NODERSA.verify("1", "Oulx2QrgeipKYBtqEDqFb2s/+ndk2cGQxO4CkhU7iBM1vyNmmvqubpsmeoUuN3waGrYZLknSEdwBkfv0tUMpFQ==", pkcs1_private, { options: { environment: "browser", encryptionScheme: "pkcs1", signingScheme: "pkcs1-sha256" } });
  console.log("pkcs1_sha256_sign_verify");
  console.log(pkcs1_sha256_sign_verify);
  let pkcs1_oaep_sha256 = NODERSA.encryptRSAWithPublicKey(data, `-----BEGIN RSA PUBLIC KEY-----
MIIBCgKCAQEA5KOq1gRNyllLNWKQy8sGpZE3Q1ULLSmzZw+eaAhj9lvqn7IsT1du
SYn08FfoOA2qMwtz+1O2l1mgzNoSVCyVpVabnTG+C9XKeZXAnJHd8aYA7l7Sxhdm
kte+iymYZ0ZBPzijo8938iugtVvqi9UgDmnY3u/NlQDqiL5BGqSxSTd/Sgmy3zD8
PYzEa3wD9vehQ5fZZ45vKIq8GNVh2Z8+IGO85FF1OsN7+b2yGJa/FmDDNn0+HP+m
PfI+kYBqEVpo0Ztbc3UdxgFwGC8O1n8AQyriwHnSOtIiuBH62J/7qyC/3LEAApRb
Dd9YszqzmODjQUddZKHmvc638VW+azc0EwIDAQAB
-----END RSA PUBLIC KEY-----
`, { outputEncoding: "base64", options: { environment: "browser", encryptionScheme: { scheme: "pkcs1_oaep", hash: "sha256" } } });
  console.log("pkcs1_oaep_sha256");
  console.log(pkcs1_oaep_sha256);
  decryptedWithPrivate = NODERSA.decryptRSAWithPrivateKey("kSZesAAyYh2hdsQnYMdGqb6gKAzTauBKouvBzWcc4+F8RvGd0nwO6mVkUMVilPgUuNxjEauHayHiY8gI3Py45UI3+km0rSGyHrS6dHiHgCkMejXHieglYzAB0IxX3Jkm4z/66bdB/D+GFy0oct5fGCMI1UHPjEAYOsazJDa8lBFNbjiWFeb/qiZtIx3vGM7KYPAZzyRf/zPbbQ8zy9xOmRuOl5nnIxgo0Okp3KO/RIPO4GZOSBA8f2lx1UtNwwrXAMpcNavtoqHVcjJ/9lcotXYQFrn5b299pSIRf2gVm8ZJ31SK6Z8cc14nKtvgnmsgClDzIXJ1o1RcDK+knVAySg==", `-----BEGIN RSA PRIVATE KEY-----
MIIEpAIBAAKCAQEA5KOq1gRNyllLNWKQy8sGpZE3Q1ULLSmzZw+eaAhj9lvqn7Is
T1duSYn08FfoOA2qMwtz+1O2l1mgzNoSVCyVpVabnTG+C9XKeZXAnJHd8aYA7l7S
xhdmkte+iymYZ0ZBPzijo8938iugtVvqi9UgDmnY3u/NlQDqiL5BGqSxSTd/Sgmy
3zD8PYzEa3wD9vehQ5fZZ45vKIq8GNVh2Z8+IGO85FF1OsN7+b2yGJa/FmDDNn0+
HP+mPfI+kYBqEVpo0Ztbc3UdxgFwGC8O1n8AQyriwHnSOtIiuBH62J/7qyC/3LEA
ApRbDd9YszqzmODjQUddZKHmvc638VW+azc0EwIDAQABAoIBADZ/QGgUzInvsLp/
zO2WbfYm39o/uhNAvk9RbLt1TIZbMFhyOpeKynHi3Swwd9xsfWX/U9zS/lGi/m31
iKrhmaW4OA1G3vqpMcK7TBbFufYwUEaA+ZJX344euH8pIfdzyneMQ4z3Far2dS7l
QsmjuilVV2kEFadveXewiYoVOWCu00w6bN8wy2SIHlQn+kIL6HQhWz12iKKflIKu
eGRdzLHsKmBt6WbY1Wuhx7HU0fAKdlBDPxCHNlI+kybUYE9o5C2vJiaVM5wqJBgZ
8Dz8kt1QbLJ910JoLXkLVQ8uC8NJKQwFtqQjTGPnEq0+wbgz6Ij599rKZkwW/xq9
l6KoUiECgYEA6Ah42tVdkNW047f03xVYXFH96RgorHRS36mR8Y+ONUq1fwKidovC
WjwVujt4OPf3l1W6iyn/F6cu/bsmvPrSc3HTN0B1V31QK4OjgetxQ2PSbTldH02J
NPzkt+v+cPxXpx/P5mgt7Weefw5txU547KubGrHUV5rBKFtIx9pj16MCgYEA/EF0
o19+D24DZAPwlDS5VbEd7FStnwY4oQ5PqbuNOSbSJLMWU0AqzXcRokp8UTyCZ0X3
ATkS1REq97kShCuR+npTR6a6DlY7sdpPI1SMLNajgB2tkx0EOzX+PfNIbHUd4jpJ
I0ZMAHv/OOtkzQHDaeTWBTrzsWm6/nTiykfduNECgYEA46AMD4HpPECqKAs66e5i
tI6q7JSKskObWVdcmQEfnSAhVOwcvPb2Ptda6UuV8S0xcwDi88rLOUUFUFzc79+P
vTkY38cYVi/VChsluDpk7ptqv0PbGu5Rf+3n4pZdEjI7OvR2W64wAAn67uIUxc7p
yiO/ET0K9rYWb6S9jXGtKMkCgYEA2kPAqoO7zZoBMQ7/oR0lp/HC1HRIbiqx4RlC
8Lgpb+QZPEwA6zPAVVvLVENi4d+bbcRp/xLlKpraNNJcJSSWAMbLPFoU7sbKjA87
HnTPfRSTEA2d3Ibk3F7Rh8TzS3Ti0JZiJjVzGZAwu41iAMifzwaD8K6boUy80eNN
QH2CaaECgYBUsLYvC/MiYg3w+LGOONuQongoVUXjGqnw2bjVa9RK7lwRdXPUqJ51
MpVO98IkoLvGSI/0sGNP3GKNhC+eMGjJAVwFyEuOn+JsmMv9Y9uStIVi5tIHIhKw
m7mp8il0kaftHdSxTbspG3tZ2fjIiFIZkLEOmRpd7ogWumgOajzUdA==
-----END RSA PRIVATE KEY-----`, { options: { environment: "browser", encryptionScheme: "pkcs1_oaep" } });
  console.log("decryptedWithPrivate");
  console.log(decryptedWithPrivate);
  (() => {
    let key2 = new NODERSA.NodeRSA({ b: 1024 });
    key2.setOptions({ encryptionScheme: "pkcs1" });
    let text = `\u4F60\u597Ddrpy node-ras`;
    let encrypted = key2.encrypt(text, "base64");
    console.log("encrypted: ", encrypted);
    const decrypted = key2.decrypt(encrypted, "utf8");
    console.log("decrypted: ", decrypted);
  })();
  let t22 = (/* @__PURE__ */ new Date()).getTime();
  console.log("rsa_demo_test \u6D4B\u8BD5\u8017\u65F6:" + (t22 - t12) + "\u6BEB\u79D2");
}
function pre() {
  if (typeof rule.\u9884\u5904\u7406 === "string" && rule.\u9884\u5904\u7406 && rule.\u9884\u5904\u7406.trim()) {
    let code = rule.\u9884\u5904\u7406.trim();
    console.log("\u6267\u884C\u9884\u5904\u7406\u4EE3\u7801:" + code);
    if (code.startsWith("js:")) {
      code = code.replace("js:", "");
    }
    try {
      eval(code);
    } catch (e9) {
      console.log(`\u9884\u5904\u7406\u6267\u884C\u5931\u8D25:${e9.message}`);
    }
  }
}
var rule = {};
var vercode = typeof pdfl === "function" ? "drpy2.1" : "drpy2";
var VERSION = vercode + " 3.9.51beta2 20240711";
var MOBILE_UA = "Mozilla/5.0 (Linux; Android 11; Pixel 5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/90.0.4430.91 Mobile Safari/537.36";
var PC_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/95.0.4638.54 Safari/537.36";
var UA = "Mozilla/5.0";
var UC_UA = "Mozilla/5.0 (Linux; U; Android 9; zh-CN; MI 9 Build/PKQ1.181121.001) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/57.0.2987.108 UCBrowser/12.5.5.1035 Mobile Safari/537.36";
var IOS_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 13_2_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/13.0.3 Mobile/15E148 Safari/604.1";
var RULE_CK = "cookie";
var CATE_EXCLUDE = "\u9996\u9875|\u7559\u8A00|APP|\u4E0B\u8F7D|\u8D44\u8BAF|\u65B0\u95FB|\u52A8\u6001";
var TAB_EXCLUDE = "\u731C\u4F60|\u559C\u6B22|\u4E0B\u8F7D|\u5267\u60C5|\u699C|\u8BC4\u8BBA";
var OCR_RETRY = 3;
var OCR_API = "https://api.nn.ci/ocr/b64/text";
if (typeof MY_URL === "undefined") {
}
var MY_URL;
var HOST;
var RKEY;
var fetch;
var print;
var log;
var rule_fetch_params;
var fetch_params;
var oheaders;
var _pdfh;
var _pdfa;
var _pd;
var DOM_CHECK_ATTR = /(url|src|href|-original|-src|-play|-url|style)$/;
var SPECIAL_URL = /^(ftp|magnet|thunder|ws):/;
var NOADD_INDEX = /:eq|:lt|:gt|:first|:last|^body$|^#/;
var URLJOIN_ATTR = /(url|src|href|-original|-src|-play|-url|style)$|^(data-|url-|src-)/;
var SELECT_REGEX = /:eq|:lt|:gt|#/g;
var SELECT_REGEX_A = /:eq|:lt|:gt/g;
var $js = { toString(func) {
  let strfun = func.toString();
  return strfun.replace(/^\(\)(\s+)?=>(\s+)?\{/, "js:").replace(/\}$/, "");
} };
function window_b64() {
  let b64map = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let base64DecodeChars = new Array(-1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, 62, -1, -1, -1, 63, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, -1, -1, -1, -1, -1, -1, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, -1, -1, -1, -1, -1, -1, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, -1, -1, -1, -1, -1);
  function btoa2(str) {
    var out, i2, len;
    var c1, c2, c3;
    len = str.length;
    i2 = 0;
    out = "";
    while (i2 < len) {
      c1 = str.charCodeAt(i2++) & 255;
      if (i2 == len) {
        out += b64map.charAt(c1 >> 2);
        out += b64map.charAt((c1 & 3) << 4);
        out += "==";
        break;
      }
      c2 = str.charCodeAt(i2++);
      if (i2 == len) {
        out += b64map.charAt(c1 >> 2);
        out += b64map.charAt((c1 & 3) << 4 | (c2 & 240) >> 4);
        out += b64map.charAt((c2 & 15) << 2);
        out += "=";
        break;
      }
      c3 = str.charCodeAt(i2++);
      out += b64map.charAt(c1 >> 2);
      out += b64map.charAt((c1 & 3) << 4 | (c2 & 240) >> 4);
      out += b64map.charAt((c2 & 15) << 2 | (c3 & 192) >> 6);
      out += b64map.charAt(c3 & 63);
    }
    return out;
  }
  function atob2(str) {
    var c1, c2, c3, c4;
    var i2, len, out;
    len = str.length;
    i2 = 0;
    out = "";
    while (i2 < len) {
      do {
        c1 = base64DecodeChars[str.charCodeAt(i2++) & 255];
      } while (i2 < len && c1 == -1);
      if (c1 == -1) break;
      do {
        c2 = base64DecodeChars[str.charCodeAt(i2++) & 255];
      } while (i2 < len && c2 == -1);
      if (c2 == -1) break;
      out += String.fromCharCode(c1 << 2 | (c2 & 48) >> 4);
      do {
        c3 = str.charCodeAt(i2++) & 255;
        if (c3 == 61) return out;
        c3 = base64DecodeChars[c3];
      } while (i2 < len && c3 == -1);
      if (c3 == -1) break;
      out += String.fromCharCode((c2 & 15) << 4 | (c3 & 60) >> 2);
      do {
        c4 = str.charCodeAt(i2++) & 255;
        if (c4 == 61) return out;
        c4 = base64DecodeChars[c4];
      } while (i2 < len && c4 == -1);
      if (c4 == -1) break;
      out += String.fromCharCode((c3 & 3) << 6 | c4);
    }
    return out;
  }
  return { atob: atob2, btoa: btoa2 };
}
if (typeof atob !== "function" || typeof btoa !== "function") {
  ({ atob, btoa } = window_b64());
}
var atob;
var btoa;
if (typeof Object.assign !== "function") {
  Object.assign = function() {
    let target = arguments[0];
    for (let i2 = 1; i2 < arguments.length; i2++) {
      let source = arguments[i2];
      for (let key2 in source) {
        if (Object.prototype.hasOwnProperty.call(source, key2)) {
          target[key2] = source[key2];
        }
      }
    }
    return target;
  };
}
if (!String.prototype.includes) {
  String.prototype.includes = function(search2, start) {
    if (typeof start !== "number") {
      start = 0;
    }
    if (start + search2.length > this.length) {
      return false;
    } else {
      return this.indexOf(search2, start) !== -1;
    }
  };
}
if (!Array.prototype.includes) {
  Object.defineProperty(Array.prototype, "includes", { value: function(searchElement, fromIndex) {
    if (this == null) {
      throw new TypeError('"this" is null or not defined');
    }
    var o2 = Object(this);
    var len = o2.length >>> 0;
    if (len === 0) {
      return false;
    }
    var n2 = fromIndex | 0;
    var k3 = Math.max(n2 >= 0 ? n2 : len - Math.abs(n2), 0);
    while (k3 < len) {
      if (o2[k3] === searchElement) {
        return true;
      }
      k3++;
    }
    return false;
  }, enumerable: false });
}
if (typeof String.prototype.startsWith !== "function") {
  String.prototype.startsWith = function(prefix) {
    return this.slice(0, prefix.length) === prefix;
  };
}
if (typeof String.prototype.endsWith !== "function") {
  String.prototype.endsWith = function(suffix) {
    return this.indexOf(suffix, this.length - suffix.length) !== -1;
  };
}
Object.defineProperty(Object.prototype, "myValues", { value: function(obj) {
  if (obj == null) {
    throw new TypeError("Cannot convert undefined or null to object");
  }
  var res = [];
  for (var k3 in obj) {
    if (obj.hasOwnProperty(k3)) {
      res.push(obj[k3]);
    }
  }
  return res;
}, enumerable: false });
if (typeof Object.prototype.values !== "function") {
  Object.defineProperty(Object.prototype, "values", { value: function(obj) {
    if (obj == null) {
      throw new TypeError("Cannot convert undefined or null to object");
    }
    var res = [];
    for (var k3 in obj) {
      if (obj.hasOwnProperty(k3)) {
        res.push(obj[k3]);
      }
    }
    return res;
  }, enumerable: false });
}
if (typeof Array.prototype.join !== "function") {
  Object.defineProperty(Array.prototype, "join", { value: function(emoji) {
    emoji = emoji || "";
    let self2 = this;
    let str = "";
    let i2 = 0;
    if (!Array.isArray(self2)) {
      throw String(self2) + "is not Array";
    }
    if (self2.length === 0) {
      return "";
    }
    if (self2.length === 1) {
      return String(self2[0]);
    }
    i2 = 1;
    str = this[0];
    for (; i2 < self2.length; i2++) {
      str += String(emoji) + String(self2[i2]);
    }
    return str;
  }, enumerable: false });
}
if (typeof Array.prototype.toReversed !== "function") {
  Object.defineProperty(Array.prototype, "toReversed", { value: function() {
    const clonedList = this.slice();
    const reversedList = clonedList.reverse();
    return reversedList;
  }, enumerable: false });
}
Object.defineProperty(Array.prototype, "append", { value: Array.prototype.push, enumerable: false });
Object.defineProperty(String.prototype, "strip", { value: String.prototype.trim, enumerable: false });
Object.defineProperty(String.prototype, "rstrip", { value: function(chars) {
  let regex = new RegExp(chars + "$");
  return this.replace(regex, "");
}, enumerable: false });
function \u662F\u5426\u6B63\u7248(vipUrl) {
  let flag2 = new RegExp("qq.com|iqiyi.com|youku.com|mgtv.com|bilibili.com|sohu.com|ixigua.com|pptv.com|miguvideo.com|le.com|1905.com|fun.tv");
  return flag2.test(vipUrl);
}
function urlDeal(vipUrl) {
  if (!vipUrl) {
    return "";
  }
  if (!\u662F\u5426\u6B63\u7248(vipUrl)) {
    return vipUrl;
  }
  if (!/miguvideo/.test(vipUrl)) {
    vipUrl = vipUrl.split("#")[0].split("?")[0];
  }
  return vipUrl;
}
function setResult(d3) {
  if (!Array.isArray(d3)) {
    return [];
  }
  VODS = [];
  d3.forEach(function(it3) {
    let obj = { vod_id: it3.url || "", vod_name: it3.title || "", vod_remarks: it3.desc || "", vod_content: it3.content || "", vod_pic: it3.pic_url || it3.img || "" };
    let keys = Object.keys(it3);
    if (keys.includes("tname")) {
      obj.type_name = it3.tname || "";
    }
    if (keys.includes("tid")) {
      obj.type_id = it3.tid || "";
    }
    if (keys.includes("year")) {
      obj.vod_year = it3.year || "";
    }
    if (keys.includes("actor")) {
      obj.vod_actor = it3.actor || "";
    }
    if (keys.includes("director")) {
      obj.vod_director = it3.director || "";
    }
    if (keys.includes("area")) {
      obj.vod_area = it3.area || "";
    }
    VODS.push(obj);
  });
  return VODS;
}
function setResult2(res) {
  VODS = res.list || [];
  return VODS;
}
function setHomeResult(res) {
  if (!res || typeof res !== "object") {
    return [];
  }
  return setResult(res.list);
}
function rc2(js3) {
  if (js3 === "maomi_aes.js") {
    var a2 = CryptoJS.enc.Utf8.parse("625222f9149e961d");
    var t3 = CryptoJS.enc.Utf8.parse("5efdtf6060e2o330");
    return { De: function(word) {
      word = CryptoJS.enc.Hex.parse(word);
      return CryptoJS.AES.decrypt(CryptoJS.enc.Base64.stringify(word), a2, { iv: t3, mode: CryptoJS.mode.CBC, padding: CryptoJS.pad.Pkcs7 }).toString(CryptoJS.enc.Utf8);
    }, En: function(word) {
      var Encrypted = CryptoJS.AES.encrypt(word, a2, { iv: t3, mode: CryptoJS.mode.CBC, padding: CryptoJS.pad.Pkcs7 });
      return Encrypted.ciphertext.toString();
    } };
  }
  return {};
}
function maoss(jxurl, ref, key) {
  fetch_params = JSON.parse(JSON.stringify(rule_fetch_params));
  eval(getCryptoJS());
  try {
    var getVideoInfo = function(text) {
      return CryptoJS.AES.decrypt(text, key, { iv, padding: CryptoJS.pad.Pkcs7 }).toString(CryptoJS.enc.Utf8);
    };
    var token_key = key == void 0 ? "dvyYRQlnPRCMdQSe" : key;
    if (ref) {
      var html = request(jxurl, { headers: { Referer: ref } });
    } else {
      var html = request(jxurl);
    }
    if (html.indexOf("&btwaf=") != -1) {
      html = request(jxurl + "&btwaf" + html.match(/&btwaf(.*?)"/)[1], { headers: { Referer: ref } });
    }
    var token_iv = html.split('_token = "')[1].split('"')[0];
    var key = CryptoJS.enc.Utf8.parse(token_key);
    var iv = CryptoJS.enc.Utf8.parse(token_iv);
    eval(html.match(/var config = {[\s\S]*?}/)[0] + "");
    if (!config.url.startsWith("http")) {
      config.url = CryptoJS.AES.decrypt(config.url, key, { iv, padding: CryptoJS.pad.Pkcs7 }).toString(CryptoJS.enc.Utf8);
    }
    return config.url;
  } catch (e9) {
    return "";
  }
}
function urlencode(str) {
  str = (str + "").toString();
  return encodeURIComponent(str).replace(/!/g, "%21").replace(/'/g, "%27").replace(/\(/g, "%28").replace(/\)/g, "%29").replace(/\*/g, "%2A").replace(/%20/g, "+");
}
function encodeUrl(str) {
  if (typeof encodeURI == "function") {
    return encodeURI(str);
  } else {
    str = (str + "").toString();
    return encodeURIComponent(str).replace(/%2F/g, "/").replace(/%3F/g, "?").replace(/%3A/g, ":").replace(/%40/g, "@").replace(/%3D/g, "=").replace(/%3A/g, ":").replace(/%2C/g, ",").replace(/%2B/g, "+").replace(/%24/g, "$");
  }
}
function base64Encode(text) {
  return CryptoJS.enc.Base64.stringify(CryptoJS.enc.Utf8.parse(text));
}
function base64Decode(text) {
  return CryptoJS.enc.Utf8.stringify(CryptoJS.enc.Base64.parse(text));
}
function md5(text) {
  return CryptoJS.MD5(text).toString();
}
function uint8ArrayToBase64(uint8Array) {
  let binaryString = String.fromCharCode.apply(null, Array.from(uint8Array));
  return btoa(binaryString);
}
function Utf8ArrayToStr(array) {
  var out, i2, len, c2;
  var char2, char3;
  out = "";
  len = array.length;
  i2 = 0;
  while (i2 < len) {
    c2 = array[i2++];
    switch (c2 >> 4) {
      case 0:
      case 1:
      case 2:
      case 3:
      case 4:
      case 5:
      case 6:
      case 7:
        out += String.fromCharCode(c2);
        break;
      case 12:
      case 13:
        char2 = array[i2++];
        out += String.fromCharCode((c2 & 31) << 6 | char2 & 63);
        break;
      case 14:
        char2 = array[i2++];
        char3 = array[i2++];
        out += String.fromCharCode((c2 & 15) << 12 | (char2 & 63) << 6 | (char3 & 63) << 0);
        break;
    }
  }
  return out;
}
function gzip(str) {
  let arr = pako.gzip(str, {});
  return uint8ArrayToBase64(arr);
}
function ungzip(b64Data) {
  let strData = atob(b64Data);
  const charData = strData.split("").map(function(x2) {
    return x2.charCodeAt(0);
  });
  const binData = new Uint8Array(charData);
  const data = pako.inflate(binData);
  return Utf8ArrayToStr(data);
}
function encodeStr(input2, encoding) {
  encoding = encoding || "gbk";
  if (encoding.startsWith("gb")) {
    const strTool = gbkTool();
    input2 = strTool.encode(input2);
  }
  return input2;
}
function decodeStr(input2, encoding) {
  encoding = encoding || "gbk";
  if (encoding.startsWith("gb")) {
    const strTool = gbkTool();
    input2 = strTool.decode(input2);
  }
  return input2;
}
function getCryptoJS() {
  return 'console.log("CryptoJS\u5DF2\u88C5\u8F7D");';
}
var RSA = { decode: function(data, key2, option) {
  option = option || {};
  if (typeof JSEncrypt === "function") {
    let chunkSize = option.chunkSize || 117;
    let privateKey = this.getPrivateKey(key2);
    const decryptor = new JSEncrypt();
    decryptor.setPrivateKey(privateKey);
    let uncrypted = "";
    uncrypted = decryptor.decryptUnicodeLong(data);
    return uncrypted;
  } else {
    return false;
  }
}, encode: function(data, key2, option) {
  option = option || {};
  if (typeof JSEncrypt === "function") {
    let chunkSize = option.chunkSize || 117;
    let publicKey = this.getPublicKey(key2);
    const encryptor = new JSEncrypt();
    encryptor.setPublicKey(publicKey);
    let encrypted = "";
    encrypted = encryptor.encryptUnicodeLong(data);
    return encrypted;
  } else {
    return false;
  }
}, fixKey(key2, prefix, endfix) {
  if (!key2.includes(prefix)) {
    key2 = prefix + key2;
  }
  if (!key2.includes(endfix)) {
    key2 += endfix;
  }
  return key2;
}, getPrivateKey(key2) {
  let prefix = "-----BEGIN RSA PRIVATE KEY-----";
  let endfix = "-----END RSA PRIVATE KEY-----";
  return this.fixKey(key2, prefix, endfix);
}, getPublicKey(key2) {
  let prefix = "-----BEGIN PUBLIC KEY-----";
  let endfix = "-----END PUBLIC KEY-----";
  return this.fixKey(key2, prefix, endfix);
} };
function getProxyUrl() {
  if (typeof getProxy === "function") {
    return getProxy(true);
  } else {
    return "http://127.0.0.1:9978/proxy?do=js";
  }
}
function fixAdM3u8(m3u8_text, m3u8_url, ad_remove) {
  if (!m3u8_text && !m3u8_url || !m3u8_text && m3u8_url && !m3u8_url.startsWith("http")) {
    return "";
  }
  if (!m3u8_text) {
    log("m3u8_url:" + m3u8_url);
    m3u8_text = request(m3u8_url);
  }
  log("len(m3u8_text):" + m3u8_text.length);
  if (!ad_remove) {
    return m3u8_text;
  }
  if (ad_remove.startsWith("reg:")) {
    ad_remove = ad_remove.slice(4);
  } else if (ad_remove.startsWith("js:")) {
    ad_remove = ad_remove.slice(3);
  }
  let m3u8_start = m3u8_text.slice(0, m3u8_text.indexOf("#EXTINF")).trim();
  let m3u8_body = m3u8_text.slice(m3u8_text.indexOf("#EXTINF"), m3u8_text.indexOf("#EXT-X-ENDLIST")).trim();
  let m3u8_end = m3u8_text.slice(m3u8_text.indexOf("#EXT-X-ENDLIST")).trim();
  let murls = [];
  let m3_body_list = m3u8_body.split("\n");
  let m3_len = m3_body_list.length;
  let i2 = 0;
  while (i2 < m3_len) {
    let mi2 = m3_body_list[i2];
    let mi_1 = m3_body_list[i2 + 1];
    if (mi2.startsWith("#EXTINF")) {
      murls.push([mi2, mi_1].join("&"));
      i2 += 2;
    } else if (mi2.startsWith("#EXT-X-DISCONTINUITY")) {
      let mi_2 = m3_body_list[i2 + 2];
      murls.push([mi2, mi_1, mi_2].join("&"));
      i2 += 3;
    } else {
      break;
    }
  }
  let new_m3u8_body = [];
  for (let murl of murls) {
    if (ad_remove && new RegExp(ad_remove).test(murl)) {
    } else {
      let murl_list = murl.split("&");
      if (!murl_list[murl_list.length - 1].startsWith("http") && m3u8_url.startsWith("http")) {
        murl_list[murl_list.length - 1] = urljoin(m3u8_url, murl_list[murl_list.length - 1]);
      }
      murl_list.forEach((it3) => {
        new_m3u8_body.push(it3);
      });
    }
  }
  new_m3u8_body = new_m3u8_body.join("\n").trim();
  m3u8_text = [m3u8_start, new_m3u8_body, m3u8_end].join("\n").trim();
  return m3u8_text;
}
function fixAdM3u8Ai(m3u8_url, headers) {
  let ts2 = (/* @__PURE__ */ new Date()).getTime();
  let option = headers ? { headers } : {};
  function b2(s1, s22) {
    let i2 = 0;
    while (i2 < s1.length) {
      if (s1[i2] !== s22[i2]) {
        break;
      }
      i2++;
    }
    return i2;
  }
  function reverseString(str) {
    return str.split("").reverse().join("");
  }
  let m3u8 = request(m3u8_url, option);
  m3u8 = m3u8.trim().split("\n").map((it3) => it3.startsWith("#") ? it3 : urljoin(m3u8_url, it3)).join("\n");
  m3u8 = m3u8.replace(/\n\n/gi, "\n");
  let last_url = m3u8.split("\n").slice(-1)[0];
  if (last_url.length < 5) {
    last_url = m3u8.split("\n").slice(-2)[0];
  }
  if (last_url.includes(".m3u8") && last_url !== m3u8_url) {
    m3u8_url = urljoin2(m3u8_url, last_url);
    log("\u5D4C\u5957\u7684m3u8_url:" + m3u8_url);
    m3u8 = request(m3u8_url, option);
  }
  let s2 = m3u8.trim().split("\n").filter((it3) => it3.trim()).join("\n");
  let ss2 = s2.split("\n");
  let firststr = "";
  let maxl = 0;
  let kk = 0;
  let kkk = 2;
  let secondstr = "";
  for (let i2 = 0; i2 < ss2.length; i2++) {
    let s3 = ss2[i2];
    if (!s3.startsWith("#")) {
      if (kk == 0) firststr = s3;
      if (kk == 1) maxl = b2(firststr, s3);
      if (kk > 1) {
        if (maxl > b2(firststr, s3)) {
          if (secondstr.length < 5) secondstr = s3;
          kkk = kkk + 2;
        } else {
          maxl = b2(firststr, s3);
          kkk++;
        }
      }
      kk++;
      if (kk >= 20) break;
    }
  }
  if (kkk > 30) firststr = secondstr;
  let firststrlen = firststr.length;
  let ml2 = Math.round(ss2.length / 2).toString().length;
  let maxc = 0;
  let laststr = ss2.toReversed().find((x2) => {
    if (!x2.startsWith("#")) {
      let k3 = b2(reverseString(firststr), reverseString(x2));
      maxl = b2(firststr, x2);
      maxc++;
      if (firststrlen - maxl <= ml2 + k3 || maxc > 10) {
        return true;
      }
    }
    return false;
  });
  log("\u6700\u540E\u4E00\u6761\u5207\u7247\uFF1A" + laststr);
  let ad_urls = [];
  for (let i2 = 0; i2 < ss2.length; i2++) {
    let s3 = ss2[i2];
    if (!s3.startsWith("#")) {
      if (b2(firststr, s3) < maxl) {
        ad_urls.push(s3);
        ss2.splice(i2 - 1, 2);
        i2 = i2 - 2;
      } else {
        ss2[i2] = urljoin(m3u8_url, s3);
      }
    } else {
      ss2[i2] = s3.replace(/URI=\"(.*)\"/, 'URI="' + urljoin(m3u8_url, "$1") + '"');
    }
  }
  log("\u5904\u7406\u7684m3u8\u5730\u5740:" + m3u8_url);
  log("----\u5E7F\u544A\u5730\u5740----");
  log(ad_urls);
  m3u8 = ss2.join("\n");
  log("\u5904\u7406\u8017\u65F6\uFF1A" + ((/* @__PURE__ */ new Date()).getTime() - ts2).toString());
  return m3u8;
}
function forceOrder(lists, key2, option) {
  let start = Math.floor(lists.length / 2);
  let end = Math.min(lists.length - 1, start + 1);
  if (start >= end) {
    return lists;
  }
  let first = lists[start];
  let second = lists[end];
  if (key2) {
    try {
      first = first[key2];
      second = second[key2];
    } catch (e9) {
    }
  }
  if (option && typeof option === "function") {
    try {
      first = option(first);
      second = option(second);
    } catch (e9) {
    }
  }
  first += "";
  second += "";
  if (first.match(/(\d+)/) && second.match(/(\d+)/)) {
    let num1 = Number(first.match(/(\d+)/)[1]);
    let num2 = Number(second.match(/(\d+)/)[1]);
    if (num1 > num2) {
      lists.reverse();
    }
  }
  return lists;
}
var VODS = [];
var VOD = {};
var TABS = [];
var LISTS = [];
function getQuery(url2) {
  try {
    if (url2.indexOf("?") > -1) {
      url2 = url2.slice(url2.indexOf("?") + 1);
    }
    let arr = url2.split("#")[0].split("&");
    const resObj = {};
    arr.forEach((item) => {
      let arr1 = item.split("=");
      let key2 = arr1[0];
      let value = arr1.slice(1).join("=");
      resObj[key2] = value;
    });
    return resObj;
  } catch (err) {
    log(`getQuery\u53D1\u751F\u9519\u8BEF:${e.message}`);
    return {};
  }
}
function urljoin(fromPath, nowPath) {
  fromPath = fromPath || "";
  nowPath = nowPath || "";
  return joinUrl(fromPath, nowPath);
}
var urljoin2 = urljoin;
var defaultParser = { pdfh, pdfa, pd };
function pdfh2(html2, parse) {
  let html22 = html2;
  try {
    if (typeof html2 !== "string") {
      html22 = html2.rr(html2.ele).toString();
    }
  } catch (e9) {
    print(`html\u5BF9\u8C61\u8F6C\u6587\u672C\u53D1\u751F\u4E86\u9519\u8BEF:${e9.message}`);
  }
  let result = defaultParser.pdfh(html22, parse);
  let option = parse.includes("&&") ? parse.split("&&").slice(-1)[0] : parse.split(" ").slice(-1)[0];
  if (/style/.test(option.toLowerCase()) && /url\(/.test(result)) {
    try {
      result = result.match(/url\((.*?)\)/)[1];
      result = result.replace(/^['|"](.*)['|"]$/, "$1");
    } catch (e9) {
    }
  }
  return result;
}
function pdfa2(html2, parse) {
  let html22 = html2;
  try {
    if (typeof html2 !== "string") {
      html22 = html2.rr(html2.ele).toString();
    }
  } catch (e9) {
    print(`html\u5BF9\u8C61\u8F6C\u6587\u672C\u53D1\u751F\u4E86\u9519\u8BEF:${e9.message}`);
  }
  return defaultParser.pdfa(html22, parse);
}
function pd2(html2, parse, uri) {
  let ret = pdfh2(html2, parse);
  if (typeof uri === "undefined" || !uri) {
    uri = "";
  }
  if (DOM_CHECK_ATTR.test(parse) && !SPECIAL_URL.test(ret)) {
    if (/http/.test(ret)) {
      ret = ret.slice(ret.indexOf("http"));
    } else {
      ret = urljoin(MY_URL, ret);
    }
  }
  return ret;
}
var parseTags = { jsp: { pdfh: pdfh2, pdfa: pdfa2, pd: pd2 }, json: { pdfh(html2, parse) {
  if (!parse || !parse.trim()) {
    return "";
  }
  if (typeof html2 === "string") {
    html2 = JSON.parse(html2);
  }
  parse = parse.trim();
  if (!parse.startsWith("$.")) {
    parse = "$." + parse;
  }
  parse = parse.split("||");
  for (let ps2 of parse) {
    let ret = Eh.jp(ps2, html2);
    if (Array.isArray(ret)) {
      ret = ret[0] || "";
    } else {
      ret = ret || "";
    }
    if (ret && typeof ret !== "string") {
      ret = ret.toString();
    }
    if (ret) {
      return ret;
    }
  }
  return "";
}, pdfa(html2, parse) {
  if (!parse || !parse.trim()) {
    return "";
  }
  if (typeof html2 === "string") {
    html2 = JSON.parse(html2);
  }
  parse = parse.trim();
  if (!parse.startsWith("$.")) {
    parse = "$." + parse;
  }
  let ret = Eh.jp(parse, html2);
  if (Array.isArray(ret) && Array.isArray(ret[0]) && ret.length === 1) {
    return ret[0] || [];
  }
  return ret || [];
}, pd(html2, parse) {
  let ret = parseTags.json.pdfh(html2, parse);
  if (ret) {
    return urljoin(MY_URL, ret);
  }
  return ret;
} }, jq: { pdfh(html2, parse) {
  if (!html2 || !parse || !parse.trim()) {
    return "";
  }
  parse = parse.trim();
  let result = defaultParser.pdfh(html2, parse);
  return result;
}, pdfa(html2, parse) {
  if (!html2 || !parse || !parse.trim()) {
    return [];
  }
  parse = parse.trim();
  let result = defaultParser.pdfa(html2, parse);
  print(`pdfa\u89E3\u6790${parse}=>${result.length}`);
  return result;
}, pd(html2, parse, base_url) {
  if (!html2 || !parse || !parse.trim()) {
    return "";
  }
  parse = parse.trim();
  base_url = base_url || MY_URL;
  return defaultParser.pd(html2, parse, base_url);
} }, getParse(p0) {
  if (p0.startsWith("jsp:")) {
    return this.jsp;
  } else if (p0.startsWith("json:")) {
    return this.json;
  } else if (p0.startsWith("jq:")) {
    return this.jq;
  } else {
    return this.jq;
  }
} };
var stringify = JSON.stringify;
var jsp = parseTags.jsp;
var jq = parseTags.jq;
function readFile(filePath) {
  filePath = filePath || "./uri.min.js";
  var fd = os.open(filePath);
  var buffer = new ArrayBuffer(1024);
  var len = os.read(fd, buffer, 0, 1024);
  console.log(len);
  let text = String.fromCharCode.apply(null, new Uint8Array(buffer));
  console.log(text);
  return text;
}
function dealJson(html2) {
  try {
    html2 = html2.trim();
    if (!(html2.startsWith("{") && html2.endsWith("}") || html2.startsWith("[") && html2.endsWith("]"))) {
      html2 = "{" + html2.match(/.*?\{(.*)\}/m)[1] + "}";
    }
  } catch (e9) {
  }
  try {
    html2 = JSON.parse(html2);
  } catch (e9) {
  }
  return html2;
}
var OcrApi = { api: OCR_API, classification: function(img) {
  let code2 = "";
  try {
    log("\u901A\u8FC7drpy_ocr\u9A8C\u8BC1\u7801\u63A5\u53E3\u8FC7\u9A8C\u8BC1...");
    let html2 = "";
    if (this.api.endsWith("drpy/text")) {
      html2 = request(this.api, { data: { img }, headers: { "User-Agent": PC_UA }, method: "POST" }, true);
    } else {
      html2 = post(this.api, { body: img });
    }
    code2 = html2 || "";
  } catch (e9) {
    log(`OCR\u8BC6\u522B\u9A8C\u8BC1\u7801\u53D1\u751F\u9519\u8BEF:${e9.message}`);
  }
  return code2;
} };
function verifyCode(url2) {
  let cnt = 0;
  let host = getHome(url2);
  let cookie = "";
  while (cnt < OCR_RETRY) {
    try {
      let yzm_url = `${host}/index.php/verify/index.html`;
      console.log(`\u9A8C\u8BC1\u7801\u94FE\u63A5:${yzm_url}`);
      let hhtml = request(yzm_url, { withHeaders: true, toBase64: true }, true);
      let json = JSON.parse(hhtml);
      if (!cookie) {
        let setCk = Object.keys(json).find((it3) => it3.toLowerCase() === "set-cookie");
        cookie = setCk ? json[setCk].split(";")[0] : "";
      }
      console.log("cookie:" + cookie);
      let img = json.body;
      let code2 = OcrApi.classification(img);
      console.log(`\u7B2C${cnt + 1}\u6B21\u9A8C\u8BC1\u7801\u8BC6\u522B\u7ED3\u679C:${code2}`);
      let submit_url = `${host}/index.php/ajax/verify_check?type=search&verify=${code2}`;
      console.log(submit_url);
      let html2 = request(submit_url, { headers: { Cookie: cookie }, method: "POST" });
      html2 = JSON.parse(html2);
      if (html2.msg === "ok") {
        console.log(`\u7B2C${cnt + 1}\u6B21\u9A8C\u8BC1\u7801\u63D0\u4EA4\u6210\u529F`);
        return cookie;
      } else if (html2.msg !== "ok" && cnt + 1 >= OCR_RETRY) {
        cookie = "";
      }
    } catch (e9) {
      console.log(`\u7B2C${cnt + 1}\u6B21\u9A8C\u8BC1\u7801\u63D0\u4EA4\u5931\u8D25:${e9.message}`);
      if (cnt + 1 >= OCR_RETRY) {
        cookie = "";
      }
    }
    cnt += 1;
  }
  return cookie;
}
function setItem(k3, v3) {
  local.set(RKEY, k3, v3);
  console.log(`\u89C4\u5219${RKEY}\u8BBE\u7F6E${k3} => ${v3}`);
}
function getItem(k3, v3) {
  return local.get(RKEY, k3) || v3;
}
function clearItem(k3) {
  local.delete(RKEY, k3);
}
function getHome(url2) {
  if (!url2) {
    return "";
  }
  let tmp = url2.split("//");
  url2 = tmp[0] + "//" + tmp[1].split("/")[0];
  try {
    url2 = decodeURIComponent(url2);
  } catch (e9) {
  }
  return url2;
}
function buildUrl(url2, obj) {
  obj = obj || {};
  if (url2.indexOf("?") < 0) {
    url2 += "?";
  }
  let param_list = [];
  let keys = Object.keys(obj);
  keys.forEach((it3) => {
    param_list.push(it3 + "=" + obj[it3]);
  });
  let prs = param_list.join("&");
  if (keys.length > 0 && !url2.endsWith("?")) {
    url2 += "&";
  }
  url2 += prs;
  return url2;
}
function $require(url) {
  eval(request(url));
}
function keysToLowerCase(obj) {
  return Object.keys(obj).reduce((result, key2) => {
    const newKey = key2.toLowerCase();
    result[newKey] = obj[key2];
    return result;
  }, {});
}
function request(url2, obj, ocr_flag) {
  ocr_flag = ocr_flag || false;
  if (typeof obj === "undefined" || !obj || obj === {}) {
    if (!fetch_params || !fetch_params.headers) {
      let headers = { "User-Agent": MOBILE_UA };
      if (rule.headers) {
        Object.assign(headers, rule.headers);
      }
      if (!fetch_params) {
        fetch_params = {};
      }
      fetch_params.headers = headers;
    }
    if (!fetch_params.headers.Referer) {
      fetch_params.headers.Referer = getHome(url2);
    }
    obj = fetch_params;
  } else {
    let headers = obj.headers || {};
    let keys = Object.keys(headers).map((it3) => it3.toLowerCase());
    if (!keys.includes("user-agent")) {
      headers["User-Agent"] = MOBILE_UA;
      if (typeof fetch_params === "object" && fetch_params && fetch_params.headers) {
        let fetch_headers = keysToLowerCase(fetch_params.headers);
        if (fetch_headers["user-agent"]) {
          headers["User-Agent"] = fetch_headers["user-agent"];
        }
      }
    }
    if (!keys.includes("referer")) {
      headers["Referer"] = getHome(url2);
    }
    obj.headers = headers;
  }
  if (rule.encoding && rule.encoding !== "utf-8" && !ocr_flag) {
    if (!obj.headers.hasOwnProperty("Content-Type") && !obj.headers.hasOwnProperty("content-type")) {
      obj.headers["Content-Type"] = "text/html; charset=" + rule.encoding;
    }
  }
  if (typeof obj.body != "undefined" && obj.body && typeof obj.body === "string") {
    if (!obj.headers.hasOwnProperty("Content-Type") && !obj.headers.hasOwnProperty("content-type")) {
      obj.headers["Content-Type"] = "application/x-www-form-urlencoded; charset=" + rule.encoding;
    }
  } else if (typeof obj.body != "undefined" && obj.body && typeof obj.body === "object") {
    obj.data = obj.body;
    delete obj.body;
  }
  if (!url2) {
    return obj.withHeaders ? "{}" : "";
  }
  if (obj.toBase64) {
    obj.buffer = 2;
    delete obj.toBase64;
  }
  if (obj.redirect === false) {
    obj.redirect = 0;
  }
  console.log(JSON.stringify(obj.headers));
  console.log("request:" + url2 + `|method:${obj.method || "GET"}|body:${obj.body || ""}`);
  let res = req(url2, obj);
  let html2 = res.content || "";
  if (obj.withHeaders) {
    let htmlWithHeaders = res.headers;
    htmlWithHeaders.body = html2;
    return JSON.stringify(htmlWithHeaders);
  } else {
    return html2;
  }
}
function post(url2, obj) {
  obj = obj || {};
  obj.method = "POST";
  return request(url2, obj);
}
function reqCookie(url2, obj, all_cookie) {
  obj = obj || {};
  obj.withHeaders = true;
  all_cookie = all_cookie || false;
  let html2 = request(url2, obj);
  let json = JSON.parse(html2);
  let setCk = Object.keys(json).find((it3) => it3.toLowerCase() === "set-cookie");
  let cookie = setCk ? json[setCk] : "";
  if (Array.isArray(cookie)) {
    cookie = cookie.join(";");
  }
  if (!all_cookie) {
    cookie = cookie.split(";")[0];
  }
  html2 = json.body;
  return { cookie, html: html2 };
}
fetch = request;
print = function(data) {
  data = data || "";
  if (typeof data == "object" && Object.keys(data).length > 0) {
    try {
      data = JSON.stringify(data);
      console.log(data);
    } catch (e9) {
      console.log(typeof data + ":" + data.length);
      return;
    }
  } else if (typeof data == "object" && Object.keys(data).length < 1) {
    console.log("null object");
  } else {
    console.log(data);
  }
};
log = print;
function checkHtml(html2, url2, obj) {
  if (/\?btwaf=/.test(html2)) {
    let btwaf = html2.match(/btwaf(.*?)"/)[1];
    url2 = url2.split("#")[0] + "?btwaf" + btwaf;
    print("\u5B9D\u5854\u9A8C\u8BC1\u8BBF\u95EE\u94FE\u63A5:" + url2);
    html2 = request(url2, obj);
  }
  return html2;
}
function getCode(url2, obj) {
  let html2 = request(url2, obj);
  html2 = checkHtml(html2, url2, obj);
  return html2;
}
function getHtml(url2) {
  let obj = {};
  if (rule.headers) {
    obj.headers = rule.headers;
  }
  let cookie = getItem(RULE_CK, "");
  if (cookie) {
    if (obj.headers && !Object.keys(obj.headers).map((it3) => it3.toLowerCase()).includes("cookie")) {
      log("\u5386\u53F2\u65E0cookie,\u65B0\u589E\u8FC7\u9A8C\u8BC1\u540E\u7684cookie");
      obj.headers["Cookie"] = cookie;
    } else if (obj.headers && obj.headers.cookie && obj.headers.cookie !== cookie) {
      obj.headers["Cookie"] = cookie;
      log("\u5386\u53F2\u6709\u5C0F\u5199\u8FC7\u671F\u7684cookie,\u66F4\u65B0\u8FC7\u9A8C\u8BC1\u540E\u7684cookie");
    } else if (obj.headers && obj.headers.Cookie && obj.headers.Cookie !== cookie) {
      obj.headers["Cookie"] = cookie;
      log("\u5386\u53F2\u6709\u5927\u5199\u8FC7\u671F\u7684cookie,\u66F4\u65B0\u8FC7\u9A8C\u8BC1\u540E\u7684cookie");
    } else if (!obj.headers) {
      obj.headers = { Cookie: cookie };
      log("\u5386\u53F2\u65E0headers,\u66F4\u65B0\u8FC7\u9A8C\u8BC1\u540E\u7684\u542Bcookie\u7684headers");
    }
  }
  let html2 = getCode(url2, obj);
  return html2;
}
function homeParse(homeObj) {
  fetch_params = JSON.parse(JSON.stringify(rule_fetch_params));
  let classes = [];
  if (homeObj.class_name && homeObj.class_url) {
    let names = homeObj.class_name.split("&");
    let urls = homeObj.class_url.split("&");
    let cnt = Math.min(names.length, urls.length);
    for (let i2 = 0; i2 < cnt; i2++) {
      classes.push({ type_id: urls[i2], type_name: names[i2] });
    }
  }
  if (homeObj.class_parse) {
    if (homeObj.class_parse.startsWith("js:")) {
      var input = homeObj.MY_URL;
      try {
        eval(homeObj.class_parse.replace("js:", ""));
        if (Array.isArray(input)) {
          classes = input;
        }
      } catch (e9) {
        log(`\u901A\u8FC7js\u52A8\u6001\u83B7\u53D6\u5206\u7C7B\u53D1\u751F\u4E86\u9519\u8BEF:${e9.message}`);
      }
    } else {
      let p3 = homeObj.class_parse.split(";");
      let p0 = p3[0];
      let _ps2 = parseTags.getParse(p0);
      let is_json = p0.startsWith("json:");
      _pdfa = _ps2.pdfa;
      _pdfh = _ps2.pdfh;
      _pd = _ps2.pd;
      MY_URL = rule.url;
      if (is_json) {
        try {
          let cms_cate_url = homeObj.MY_URL.replace("ac=detail", "ac=list");
          let html2 = homeObj.home_html || getHtml(cms_cate_url);
          if (html2) {
            if (cms_cate_url === homeObj.MY_URL) {
              homeHtmlCache = html2;
            }
            let list = _pdfa(html2, p0.replace("json:", ""));
            if (list && list.length > 0) {
              classes = list;
            }
          }
        } catch (e9) {
          console.log(e9.message);
        }
      } else if (p3.length >= 3 && !is_json) {
        try {
          let html2 = homeObj.home_html || getHtml(homeObj.MY_URL);
          if (html2) {
            homeHtmlCache = html2;
            let list = _pdfa(html2, p0);
            if (list && list.length > 0) {
              list.forEach((it3, idex) => {
                try {
                  let name = _pdfh(it3, p3[1]);
                  if (homeObj.cate_exclude && new RegExp(homeObj.cate_exclude).test(name)) {
                    return;
                  }
                  let url2 = _pd(it3, p3[2]);
                  if (p3.length > 3 && p3[3] && !homeObj.home_html) {
                    let exp = new RegExp(p3[3]);
                    url2 = url2.match(exp)[1];
                  }
                  classes.push({ type_id: url2.trim(), type_name: name.trim() });
                } catch (e9) {
                  console.log(`\u5206\u7C7B\u5217\u8868\u5B9A\u4F4D\u7B2C${idex}\u4E2A\u5143\u7D20\u6B63\u5E38\u62A5\u9519:${e9.message}`);
                }
              });
            }
          }
        } catch (e9) {
          console.log(e9.message);
        }
      }
    }
  }
  classes = classes.filter((it3) => !homeObj.cate_exclude || !new RegExp(homeObj.cate_exclude).test(it3.type_name));
  let resp = { class: classes };
  if (homeObj.filter) {
    resp.filters = homeObj.filter;
  }
  console.log(JSON.stringify(resp));
  return JSON.stringify(resp);
}
function getPP(p3, pn2, pp2, ppn) {
  try {
    let ps2 = p3[pn2] === "*" && pp2.length > ppn ? pp2[ppn] : p3[pn2];
    return ps2;
  } catch (e9) {
    return "";
  }
}
function homeVodParse(homeVodObj) {
  fetch_params = JSON.parse(JSON.stringify(rule_fetch_params));
  let d = [];
  MY_URL = homeVodObj.homeUrl;
  console.log(MY_URL);
  let t1 = (/* @__PURE__ */ new Date()).getTime();
  let p = homeVodObj.\u63A8\u8350;
  print("p:" + p);
  if (p === "*" && rule.\u4E00\u7EA7) {
    p = rule.\u4E00\u7EA7;
    homeVodObj.double = false;
  }
  if (!p || typeof p !== "string") {
    return "{}";
  }
  p = p.trim();
  let pp = rule.\u4E00\u7EA7 ? rule.\u4E00\u7EA7.split(";") : [];
  if (p.startsWith("js:")) {
    const TYPE = "home";
    var input = MY_URL;
    HOST = rule.host;
    eval(p.replace("js:", ""));
    d = VODS;
  } else {
    p = p.split(";");
    if (!homeVodObj.double && p.length < 5) {
      return "{}";
    } else if (homeVodObj.double && p.length < 6) {
      return "{}";
    }
    let p0 = getPP(p, 0, pp, 0);
    let _ps2 = parseTags.getParse(p0);
    _pdfa = _ps2.pdfa;
    _pdfh = _ps2.pdfh;
    _pd = _ps2.pd;
    let is_json = p0.startsWith("json:");
    p0 = p0.replace(/^(jsp:|json:|jq:)/, "");
    let html2 = homeHtmlCache || getHtml(MY_URL);
    homeHtmlCache = void 0;
    if (is_json) {
      html2 = dealJson(html2);
    }
    try {
      console.log("double:" + homeVodObj.double);
      if (homeVodObj.double) {
        let items = _pdfa(html2, p0);
        let p1 = getPP(p, 1, pp, 0);
        let p22 = getPP(p, 2, pp, 1);
        let p3 = getPP(p, 3, pp, 2);
        let p4 = getPP(p, 4, pp, 3);
        let p5 = getPP(p, 5, pp, 4);
        let p6 = getPP(p, 6, pp, 5);
        for (let item of items) {
          let items2 = _pdfa(item, p1);
          for (let item2 of items2) {
            try {
              let title = _pdfh(item2, p22);
              let img = "";
              try {
                img = _pd(item2, p3);
              } catch (e9) {
              }
              let desc2 = "";
              try {
                desc2 = _pdfh(item2, p4);
              } catch (e9) {
              }
              let links = [];
              for (let _p5 of p5.split("+")) {
                let link = !homeVodObj.detailUrl ? _pd(item2, _p5, MY_URL) : _pdfh(item2, _p5);
                links.push(link);
              }
              let content;
              if (p.length > 6 && p[6]) {
                content = _pdfh(item2, p6);
              } else {
                content = "";
              }
              let vid = links.join("$");
              if (rule.\u4E8C\u7EA7 === "*") {
                vid = vid + "@@" + title + "@@" + img;
              }
              let vod2 = { vod_name: title, vod_pic: img, vod_remarks: desc2, vod_content: content, vod_id: vid };
              d.push(vod2);
            } catch (e9) {
              console.log(`\u9996\u9875\u5217\u8868\u53CC\u5C42\u5B9A\u4F4D\u5904\u7406\u53D1\u751F\u9519\u8BEF:${e9.message}`);
            }
          }
        }
      } else {
        let items = _pdfa(html2, p0);
        let p1 = getPP(p, 1, pp, 1);
        let p22 = getPP(p, 2, pp, 2);
        let p3 = getPP(p, 3, pp, 3);
        let p4 = getPP(p, 4, pp, 4);
        let p5 = getPP(p, 5, pp, 5);
        for (let item of items) {
          try {
            let title = _pdfh(item, p1);
            let img = "";
            try {
              img = _pd(item, p22, MY_URL);
            } catch (e9) {
            }
            let desc2 = "";
            try {
              desc2 = _pdfh(item, p3);
            } catch (e9) {
            }
            let links = [];
            for (let _p5 of p4.split("+")) {
              let link = !homeVodObj.detailUrl ? _pd(item, _p5, MY_URL) : _pdfh(item, _p5);
              links.push(link);
            }
            let content;
            if (p.length > 5 && p[5]) {
              content = _pdfh(item, p5);
            } else {
              content = "";
            }
            let vid = links.join("$");
            if (rule.\u4E8C\u7EA7 === "*") {
              vid = vid + "@@" + title + "@@" + img;
            }
            let vod2 = { vod_name: title, vod_pic: img, vod_remarks: desc2, vod_content: content, vod_id: vid };
            d.push(vod2);
          } catch (e9) {
            console.log(`\u9996\u9875\u5217\u8868\u5355\u5C42\u5B9A\u4F4D\u5904\u7406\u53D1\u751F\u9519\u8BEF:${e9.message}`);
          }
        }
      }
    } catch (e9) {
    }
  }
  let t2 = (/* @__PURE__ */ new Date()).getTime();
  console.log("\u52A0\u8F7D\u9996\u9875\u63A8\u8350\u8017\u65F6:" + (t2 - t1) + "\u6BEB\u79D2");
  if (rule.\u56FE\u7247\u66FF\u6362) {
    if (rule.\u56FE\u7247\u66FF\u6362.startsWith("js:")) {
      d.forEach((it) => {
        try {
          var input = it.vod_pic;
          eval(rule.\u56FE\u7247\u66FF\u6362.trim().replace("js:", ""));
          it.vod_pic = input;
        } catch (e9) {
          log(`\u56FE\u7247:${it.vod_pic}\u66FF\u6362\u9519\u8BEF:${e9.message}`);
        }
      });
    } else if (rule.\u56FE\u7247\u66FF\u6362.includes("=>")) {
      let replace_from = rule.\u56FE\u7247\u66FF\u6362.split("=>")[0];
      let replace_to = rule.\u56FE\u7247\u66FF\u6362.split("=>")[1];
      d.forEach((it3) => {
        if (it3.vod_pic && it3.vod_pic.startsWith("http")) {
          it3.vod_pic = it3.vod_pic.replace(replace_from, replace_to);
        }
      });
    }
  }
  if (rule.\u56FE\u7247\u6765\u6E90) {
    d.forEach((it3) => {
      if (it3.vod_pic && it3.vod_pic.startsWith("http")) {
        it3.vod_pic = it3.vod_pic + rule.\u56FE\u7247\u6765\u6E90;
      }
    });
  }
  if (d.length > 0) {
    print(d.slice(0, 2));
  }
  return JSON.stringify({ list: d });
}
function categoryParse(cateObj) {
  fetch_params = JSON.parse(JSON.stringify(rule_fetch_params));
  let p = cateObj.\u4E00\u7EA7;
  if (!p || typeof p !== "string") {
    return "{}";
  }
  let d = [];
  let url = cateObj.url.replaceAll("fyclass", cateObj.tid);
  if (cateObj.pg === 1 && url.includes("[") && url.includes("]")) {
    url = url.split("[")[1].split("]")[0];
  } else if (cateObj.pg > 1 && url.includes("[") && url.includes("]")) {
    url = url.split("[")[0];
  }
  if (rule.filter_url) {
    if (!/fyfilter/.test(url)) {
      if (!url.endsWith("&") && !rule.filter_url.startsWith("&")) {
        url += "&";
      }
      url += rule.filter_url;
    } else {
      url = url.replace("fyfilter", rule.filter_url);
    }
    url = url.replaceAll("fyclass", cateObj.tid);
    let fl2 = cateObj.filter ? cateObj.extend : {};
    if (rule.filter_def && typeof rule.filter_def === "object") {
      try {
        if (Object.keys(rule.filter_def).length > 0 && rule.filter_def.hasOwnProperty(cateObj.tid)) {
          let self_fl_def = rule.filter_def[cateObj.tid];
          if (self_fl_def && typeof self_fl_def === "object") {
            let fl_def = JSON.parse(JSON.stringify(self_fl_def));
            fl2 = Object.assign(fl_def, fl2);
          }
        }
      } catch (e9) {
        print(`\u5408\u5E76\u4E0D\u540C\u5206\u7C7B\u5BF9\u5E94\u7684\u9ED8\u8BA4\u7B5B\u9009\u51FA\u9519:${e9.message}`);
      }
    }
    let new_url;
    new_url = Eh.jinja2(url, { fl: fl2, fyclass: cateObj.tid });
    url = new_url;
  }
  if (/fypage/.test(url)) {
    if (url.includes("(") && url.includes(")")) {
      let url_rep = url.match(/.*?\((.*)\)/)[1];
      let cnt_page = url_rep.replaceAll("fypage", cateObj.pg);
      let cnt_pg = eval(cnt_page);
      url = url.replaceAll(url_rep, cnt_pg).replaceAll("(", "").replaceAll(")", "");
    } else {
      url = url.replaceAll("fypage", cateObj.pg);
    }
  }
  MY_URL = url;
  console.log(MY_URL);
  p = p.trim();
  const MY_CATE = cateObj.tid;
  if (p.startsWith("js:")) {
    var MY_FL = cateObj.extend;
    const TYPE = "cate";
    var input = MY_URL;
    const MY_PAGE = cateObj.pg;
    var desc = "";
    eval(p.trim().replace("js:", ""));
    d = VODS;
  } else {
    p = p.split(";");
    if (p.length < 5) {
      return "{}";
    }
    let _ps2 = parseTags.getParse(p[0]);
    _pdfa = _ps2.pdfa;
    _pdfh = _ps2.pdfh;
    _pd = _ps2.pd;
    let is_json = p[0].startsWith("json:");
    p[0] = p[0].replace(/^(jsp:|json:|jq:)/, "");
    try {
      let html2 = getHtml(MY_URL);
      if (html2) {
        if (is_json) {
          html2 = dealJson(html2);
        }
        let list = _pdfa(html2, p[0]);
        list.forEach((it3) => {
          let links = p[4].split("+").map((p4) => {
            return !rule.detailUrl ? _pd(it3, p4, MY_URL) : _pdfh(it3, p4);
          });
          let link = links.join("$");
          let vod_id2 = rule.detailUrl ? MY_CATE + "$" + link : link;
          let vod_name2 = _pdfh(it3, p[1]).replace(/\n|\t/g, "").trim();
          let vod_pic2 = _pd(it3, p[2], MY_URL);
          if (rule.\u4E8C\u7EA7 === "*") {
            vod_id2 = vod_id2 + "@@" + vod_name2 + "@@" + vod_pic2;
          }
          d.push({ vod_id: vod_id2, vod_name: vod_name2, vod_pic: vod_pic2, vod_remarks: _pdfh(it3, p[3]).replace(/\n|\t/g, "").trim() });
        });
      }
    } catch (e9) {
      console.log(e9.message);
    }
  }
  if (rule.\u56FE\u7247\u66FF\u6362) {
    if (rule.\u56FE\u7247\u66FF\u6362.startsWith("js:")) {
      d.forEach((it) => {
        try {
          var input = it.vod_pic;
          eval(rule.\u56FE\u7247\u66FF\u6362.trim().replace("js:", ""));
          it.vod_pic = input;
        } catch (e9) {
          log(`\u56FE\u7247:${it.vod_pic}\u66FF\u6362\u9519\u8BEF:${e9.message}`);
        }
      });
    } else if (rule.\u56FE\u7247\u66FF\u6362.includes("=>")) {
      let replace_from = rule.\u56FE\u7247\u66FF\u6362.split("=>")[0];
      let replace_to = rule.\u56FE\u7247\u66FF\u6362.split("=>")[1];
      d.forEach((it3) => {
        if (it3.vod_pic && it3.vod_pic.startsWith("http")) {
          it3.vod_pic = it3.vod_pic.replace(replace_from, replace_to);
        }
      });
    }
  }
  if (rule.\u56FE\u7247\u6765\u6E90) {
    d.forEach((it3) => {
      if (it3.vod_pic && it3.vod_pic.startsWith("http")) {
        it3.vod_pic = it3.vod_pic + rule.\u56FE\u7247\u6765\u6E90;
      }
    });
  }
  if (d.length > 0) {
    print(d.slice(0, 2));
  }
  let pagecount = 0;
  if (rule.pagecount && typeof rule.pagecount === "object" && rule.pagecount.hasOwnProperty(MY_CATE)) {
    print(`MY_CATE:${MY_CATE},pagecount:${JSON.stringify(rule.pagecount)}`);
    pagecount = parseInt(rule.pagecount[MY_CATE]);
  }
  let nodata = { list: [{ vod_name: "\u65E0\u6570\u636E,\u9632\u65E0\u9650\u8BF7\u6C42", vod_id: "no_data", vod_remarks: "\u4E0D\u8981\u70B9,\u4F1A\u5D29\u7684", vod_pic: "https://ghproxy.net/https://raw.githubusercontent.com/hjdhnx/dr_py/main/404.jpg" }], total: 1, pagecount: 1, page: 1, limit: 1 };
  let vod = d.length < 1 ? JSON.stringify(nodata) : JSON.stringify({ page: parseInt(cateObj.pg), pagecount: pagecount || 999, limit: 20, total: 999, list: d });
  return vod;
}
function searchParse(searchObj) {
  fetch_params = JSON.parse(JSON.stringify(rule_fetch_params));
  let d = [];
  if (!searchObj.searchUrl) {
    return "{}";
  }
  let p = searchObj.\u641C\u7D22 === "*" && rule.\u4E00\u7EA7 ? rule.\u4E00\u7EA7 : searchObj.\u641C\u7D22;
  if (!p || typeof p !== "string") {
    return "{}";
  }
  p = p.trim();
  let pp = rule.\u4E00\u7EA7 ? rule.\u4E00\u7EA7.split(";") : [];
  let url = searchObj.searchUrl.replaceAll("**", searchObj.wd);
  if (searchObj.pg === 1 && url.includes("[") && url.includes("]") && !url.includes("#")) {
    url = url.split("[")[1].split("]")[0];
  } else if (searchObj.pg > 1 && url.includes("[") && url.includes("]") && !url.includes("#")) {
    url = url.split("[")[0];
  }
  if (/fypage/.test(url)) {
    if (url.includes("(") && url.includes(")")) {
      let url_rep = url.match(/.*?\((.*)\)/)[1];
      let cnt_page = url_rep.replaceAll("fypage", searchObj.pg);
      let cnt_pg = eval(cnt_page);
      url = url.replaceAll(url_rep, cnt_pg).replaceAll("(", "").replaceAll(")", "");
    } else {
      url = url.replaceAll("fypage", searchObj.pg);
    }
  }
  MY_URL = url;
  console.log(MY_URL);
  if (p.startsWith("js:")) {
    const TYPE = "search";
    const MY_PAGE = searchObj.pg;
    const KEY = searchObj.wd;
    var input = MY_URL;
    var detailUrl = rule.detailUrl || "";
    eval(p.trim().replace("js:", ""));
    d = VODS;
  } else {
    p = p.split(";");
    if (p.length < 5) {
      return "{}";
    }
    let p0 = getPP(p, 0, pp, 0);
    let _ps2 = parseTags.getParse(p0);
    _pdfa = _ps2.pdfa;
    _pdfh = _ps2.pdfh;
    _pd = _ps2.pd;
    let is_json = p0.startsWith("json:");
    p0 = p0.replace(/^(jsp:|json:|jq:)/, "");
    try {
      let req_method = MY_URL.split(";").length > 1 ? MY_URL.split(";")[1].toLowerCase() : "get";
      let html2;
      if (req_method === "post") {
        let rurls = MY_URL.split(";")[0].split("#");
        let rurl = rurls[0];
        let params = rurls.length > 1 ? rurls[1] : "";
        print(`post=\u300Brurl:${rurl},params:${params}`);
        let _fetch_params = JSON.parse(JSON.stringify(rule_fetch_params));
        let postData = { body: params };
        Object.assign(_fetch_params, postData);
        html2 = post(rurl, _fetch_params);
      } else if (req_method === "postjson") {
        let rurls = MY_URL.split(";")[0].split("#");
        let rurl = rurls[0];
        let params = rurls.length > 1 ? rurls[1] : "";
        print(`postjson-\u300Brurl:${rurl},params:${params}`);
        try {
          params = JSON.parse(params);
        } catch (e9) {
          params = "{}";
        }
        let _fetch_params = JSON.parse(JSON.stringify(rule_fetch_params));
        let postData = { body: params };
        Object.assign(_fetch_params, postData);
        html2 = post(rurl, _fetch_params);
      } else {
        html2 = getHtml(MY_URL);
      }
      if (html2) {
        if (/系统安全验证|输入验证码/.test(html2)) {
          let cookie = verifyCode(MY_URL);
          if (cookie) {
            console.log(`\u672C\u6B21\u6210\u529F\u8FC7\u9A8C\u8BC1,cookie:${cookie}`);
            setItem(RULE_CK, cookie);
          } else {
            console.log(`\u672C\u6B21\u81EA\u52A8\u8FC7\u641C\u7D22\u9A8C\u8BC1\u5931\u8D25,cookie:${cookie}`);
          }
          html2 = getHtml(MY_URL);
        }
        if (!html2.includes(searchObj.wd)) {
          console.log("\u641C\u7D22\u7ED3\u679C\u6E90\u7801\u672A\u5305\u542B\u5173\u952E\u5B57,\u7591\u4F3C\u641C\u7D22\u5931\u8D25,\u6B63\u4E3A\u60A8\u6253\u5370\u7ED3\u679C\u6E90\u7801");
          console.log(html2);
        }
        if (is_json) {
          html2 = dealJson(html2);
        }
        let list = _pdfa(html2, p0);
        let p1 = getPP(p, 1, pp, 1);
        let p22 = getPP(p, 2, pp, 2);
        let p3 = getPP(p, 3, pp, 3);
        let p4 = getPP(p, 4, pp, 4);
        let p5 = getPP(p, 5, pp, 5);
        list.forEach((it3) => {
          let links = p4.split("+").map((_p4) => {
            return !rule.detailUrl ? _pd(it3, _p4, MY_URL) : _pdfh(it3, _p4);
          });
          let link = links.join("$");
          let content;
          if (p.length > 5 && p[5]) {
            content = _pdfh(it3, p5);
          } else {
            content = "";
          }
          let vod_id2 = link;
          let vod_name2 = _pdfh(it3, p1).replace(/\n|\t/g, "").trim();
          let vod_pic2 = _pd(it3, p22, MY_URL);
          if (rule.\u4E8C\u7EA7 === "*") {
            vod_id2 = vod_id2 + "@@" + vod_name2 + "@@" + vod_pic2;
          }
          let ob = { vod_id: vod_id2, vod_name: vod_name2, vod_pic: vod_pic2, vod_remarks: _pdfh(it3, p3).replace(/\n|\t/g, "").trim(), vod_content: content.replace(/\n|\t/g, "").trim() };
          d.push(ob);
        });
      }
    } catch (e9) {
      print(`\u641C\u7D22\u53D1\u751F\u9519\u8BEF:${e9.message}`);
      return "{}";
    }
  }
  if (rule.\u56FE\u7247\u66FF\u6362) {
    if (rule.\u56FE\u7247\u66FF\u6362.startsWith("js:")) {
      d.forEach((it) => {
        try {
          var input = it.vod_pic;
          eval(rule.\u56FE\u7247\u66FF\u6362.trim().replace("js:", ""));
          it.vod_pic = input;
        } catch (e9) {
          log(`\u56FE\u7247:${it.vod_pic}\u66FF\u6362\u9519\u8BEF:${e9.message}`);
        }
      });
    } else if (rule.\u56FE\u7247\u66FF\u6362.includes("=>")) {
      let replace_from = rule.\u56FE\u7247\u66FF\u6362.split("=>")[0];
      let replace_to = rule.\u56FE\u7247\u66FF\u6362.split("=>")[1];
      d.forEach((it3) => {
        if (it3.vod_pic && it3.vod_pic.startsWith("http")) {
          it3.vod_pic = it3.vod_pic.replace(replace_from, replace_to);
        }
      });
    }
  }
  if (rule.\u56FE\u7247\u6765\u6E90) {
    d.forEach((it3) => {
      if (it3.vod_pic && it3.vod_pic.startsWith("http")) {
        it3.vod_pic = it3.vod_pic + rule.\u56FE\u7247\u6765\u6E90;
      }
    });
  }
  return JSON.stringify({ page: parseInt(searchObj.pg), pagecount: 10, limit: 20, total: 100, list: d });
}
function detailParse(detailObj) {
  let t1 = (/* @__PURE__ */ new Date()).getTime();
  fetch_params = JSON.parse(JSON.stringify(rule_fetch_params));
  let orId = detailObj.orId;
  let vod_name = "\u7247\u540D";
  let vod_pic = "";
  let vod_id = orId;
  if (rule.\u4E8C\u7EA7 === "*") {
    let extra = orId.split("@@");
    vod_name = extra.length > 1 ? extra[1] : vod_name;
    vod_pic = extra.length > 2 ? extra[2] : vod_pic;
  }
  let vod = { vod_id, vod_name, vod_pic, type_name: "\u7C7B\u578B", vod_year: "\u5E74\u4EFD", vod_area: "\u5730\u533A", vod_remarks: "\u66F4\u65B0\u4FE1\u606F", vod_actor: "\u4E3B\u6F14", vod_director: "\u5BFC\u6F14", vod_content: "\u7B80\u4ECB" };
  let p = detailObj.\u4E8C\u7EA7;
  let url = detailObj.url;
  let detailUrl = detailObj.detailUrl;
  let fyclass = detailObj.fyclass;
  let tab_exclude = detailObj.tab_exclude;
  let html = detailObj.html || "";
  MY_URL = url;
  if (detailObj.\u4E8C\u7EA7\u8BBF\u95EE\u524D) {
    try {
      print(`\u5C1D\u8BD5\u5728\u4E8C\u7EA7\u8BBF\u95EE\u524D\u6267\u884C\u4EE3\u7801:${detailObj.\u4E8C\u7EA7\u8BBF\u95EE\u524D}`);
      eval(detailObj.\u4E8C\u7EA7\u8BBF\u95EE\u524D.trim().replace("js:", ""));
    } catch (e9) {
      print(`\u4E8C\u7EA7\u8BBF\u95EE\u524D\u6267\u884C\u4EE3\u7801\u51FA\u73B0\u9519\u8BEF:${e9.message}`);
    }
  }
  if (p === "*") {
    vod.vod_play_from = "\u514D\u8D39\u5206\u4EAB";
    vod.vod_remarks = detailUrl;
    vod.vod_actor = "\u6CA1\u6709\u4E8C\u7EA7,\u53EA\u6709\u4E00\u7EA7\u94FE\u63A5\u76F4\u63A5\u55C5\u63A2\u64AD\u653E";
    vod.vod_content = MY_URL;
    vod.vod_play_url = "\u55C5\u63A2\u64AD\u653E$" + MY_URL.split("@@")[0];
  } else if (typeof p === "string" && p.trim().startsWith("js:")) {
    const TYPE = "detail";
    var input = MY_URL;
    var play_url = "";
    eval(p.trim().replace("js:", ""));
    vod = VOD;
    console.log(JSON.stringify(vod));
  } else if (p && typeof p === "object") {
    let tt1 = (/* @__PURE__ */ new Date()).getTime();
    if (!html) {
      html = getHtml(MY_URL);
    }
    print(`\u4E8C\u7EA7${MY_URL}\u4EC5\u83B7\u53D6\u6E90\u7801\u8017\u65F6:${(/* @__PURE__ */ new Date()).getTime() - tt1}\u6BEB\u79D2`);
    let _ps;
    if (p.is_json) {
      print("\u4E8C\u7EA7\u662Fjson");
      _ps = parseTags.json;
      html = dealJson(html);
    } else if (p.is_jsp) {
      print("\u4E8C\u7EA7\u662Fjsp");
      _ps = parseTags.jsp;
    } else if (p.is_jq) {
      print("\u4E8C\u7EA7\u662Fjq");
      _ps = parseTags.jq;
    } else {
      print("\u4E8C\u7EA7\u9ED8\u8BA4jq");
      _ps = parseTags.jq;
    }
    let tt2 = (/* @__PURE__ */ new Date()).getTime();
    print(`\u4E8C\u7EA7${MY_URL}\u83B7\u53D6\u5E76\u88C5\u8F7D\u6E90\u7801\u8017\u65F6:${tt2 - tt1}\u6BEB\u79D2`);
    _pdfa = _ps.pdfa;
    _pdfh = _ps.pdfh;
    _pd = _ps.pd;
    if (p.title) {
      let p1 = p.title.split(";");
      vod.vod_name = _pdfh(html, p1[0]).replace(/\n|\t/g, "").trim();
      let type_name = p1.length > 1 ? _pdfh(html, p1[1]).replace(/\n|\t/g, "").replace(/ /g, "").trim() : "";
      vod.type_name = type_name || vod.type_name;
    }
    if (p.desc) {
      try {
        let p1 = p.desc.split(";");
        vod.vod_remarks = _pdfh(html, p1[0]).replace(/\n|\t/g, "").trim();
        vod.vod_year = p1.length > 1 ? _pdfh(html, p1[1]).replace(/\n|\t/g, "").trim() : "";
        vod.vod_area = p1.length > 2 ? _pdfh(html, p1[2]).replace(/\n|\t/g, "").trim() : "";
        vod.vod_actor = p1.length > 3 ? _pdfh(html, p1[3]).replace(/\n|\t/g, "").trim() : "";
        vod.vod_director = p1.length > 4 ? _pdfh(html, p1[4]).replace(/\n|\t/g, "").trim() : "";
      } catch (e9) {
      }
    }
    if (p.content) {
      try {
        let p1 = p.content.split(";");
        vod.vod_content = _pdfh(html, p1[0]).replace(/\n|\t/g, "").trim();
      } catch (e9) {
      }
    }
    if (p.img) {
      try {
        let p1 = p.img.split(";");
        vod.vod_pic = _pd(html, p1[0], MY_URL);
      } catch (e9) {
      }
    }
    let vod_play_from = "$$$";
    let playFrom = [];
    if (p.\u91CD\u5B9A\u5411 && p.\u91CD\u5B9A\u5411.startsWith("js:")) {
      print("\u5F00\u59CB\u6267\u884C\u91CD\u5B9A\u5411\u4EE3\u7801:" + p.\u91CD\u5B9A\u5411);
      html = eval(p.\u91CD\u5B9A\u5411.replace("js:", ""));
    }
    if (p.tabs) {
      if (p.tabs.startsWith("js:")) {
        print("\u5F00\u59CB\u6267\u884Ctabs\u4EE3\u7801:" + p.tabs);
        var input = MY_URL;
        eval(p.tabs.replace("js:", ""));
        playFrom = TABS;
      } else {
        let p_tab = p.tabs.split(";")[0];
        let vHeader = _pdfa(html, p_tab);
        console.log(vHeader.length);
        let tab_text = p.tab_text || "body&&Text";
        let new_map = {};
        for (let v3 of vHeader) {
          let v_title = _pdfh(v3, tab_text).trim();
          if (!v_title) {
            v_title = "\u7EBF\u8DEF\u7A7A";
          }
          console.log(v_title);
          if (tab_exclude && new RegExp(tab_exclude).test(v_title)) {
            continue;
          }
          if (!new_map.hasOwnProperty(v_title)) {
            new_map[v_title] = 1;
          } else {
            new_map[v_title] += 1;
          }
          if (new_map[v_title] > 1) {
            v_title += Number(new_map[v_title] - 1);
          }
          playFrom.push(v_title);
        }
      }
      console.log(JSON.stringify(playFrom));
    } else {
      playFrom = ["\u514D\u8D39\u5206\u4EAB"];
    }
    vod.vod_play_from = playFrom.join(vod_play_from);
    let vod_play_url = "$$$";
    let vod_tab_list = [];
    if (p.lists) {
      if (p.lists.startsWith("js:")) {
        print("\u5F00\u59CB\u6267\u884Clists\u4EE3\u7801:" + p.lists);
        try {
          var input = MY_URL;
          var play_url = "";
          eval(p.lists.replace("js:", ""));
          for (let i2 in LISTS) {
            if (LISTS.hasOwnProperty(i2)) {
              try {
                LISTS[i2] = LISTS[i2].map((it3) => it3.split("$").slice(0, 2).join("$"));
              } catch (e9) {
                print(`\u683C\u5F0F\u5316LISTS\u53D1\u751F\u9519\u8BEF:${e9.message}`);
              }
            }
          }
          vod_play_url = LISTS.map((it3) => it3.join("#")).join(vod_play_url);
        } catch (e9) {
          print(`js\u6267\u884Clists: \u53D1\u751F\u9519\u8BEF:${e9.message}`);
        }
      } else {
        let list_text = p.list_text || "body&&Text";
        let list_url = p.list_url || "a&&href";
        let list_url_prefix = p.list_url_prefix || "";
        let is_tab_js = p.tabs.trim().startsWith("js:");
        for (let i2 = 0; i2 < playFrom.length; i2++) {
          let tab_name = playFrom[i2];
          let tab_ext = p.tabs.split(";").length > 1 && !is_tab_js ? p.tabs.split(";")[1] : "";
          let p1 = p.lists.replaceAll("#idv", tab_name).replaceAll("#id", i2);
          tab_ext = tab_ext.replaceAll("#idv", tab_name).replaceAll("#id", i2);
          let tabName = tab_ext ? _pdfh(html, tab_ext) : tab_name;
          console.log(tabName);
          let new_vod_list = [];
          let tt12 = (/* @__PURE__ */ new Date()).getTime();
          if (typeof pdfl === "function") {
            new_vod_list = pdfl(html, p1, list_text, list_url, MY_URL);
            if (list_url_prefix) {
              new_vod_list = new_vod_list.map((it3) => it3.split("$")[0] + "$" + list_url_prefix + it3.split("$").slice(1).join("$"));
            }
          } else {
            let vodList = [];
            try {
              vodList = _pdfa(html, p1);
              console.log("len(vodList):" + vodList.length);
            } catch (e9) {
            }
            for (let i3 = 0; i3 < vodList.length; i3++) {
              let it3 = vodList[i3];
              new_vod_list.push(_pdfh(it3, list_text).trim() + "$" + list_url_prefix + _pd(it3, list_url, MY_URL));
            }
          }
          if (new_vod_list.length > 0) {
            new_vod_list = forceOrder(new_vod_list, "", (x2) => x2.split("$")[0]);
            console.log(`drpy\u5F71\u54CD\u6027\u80FD\u4EE3\u7801\u5171\u8BA1\u5217\u8868\u6570\u5FAA\u73AF\u6B21\u6570:${new_vod_list.length},\u8017\u65F6:${(/* @__PURE__ */ new Date()).getTime() - tt12}\u6BEB\u79D2`);
          }
          let vlist = new_vod_list.join("#");
          vod_tab_list.push(vlist);
        }
        vod_play_url = vod_tab_list.join(vod_play_url);
      }
    }
    vod.vod_play_url = vod_play_url;
  }
  if (rule.\u56FE\u7247\u66FF\u6362 && rule.\u56FE\u7247\u66FF\u6362.includes("=>")) {
    let replace_from = rule.\u56FE\u7247\u66FF\u6362.split("=>")[0];
    let replace_to = rule.\u56FE\u7247\u66FF\u6362.split("=>")[1];
    vod.vod_pic = vod.vod_pic.replace(replace_from, replace_to);
  }
  if (rule.\u56FE\u7247\u6765\u6E90 && vod.vod_pic && vod.vod_pic.startsWith("http")) {
    vod.vod_pic = vod.vod_pic + rule.\u56FE\u7247\u6765\u6E90;
  }
  if (!vod.vod_id || vod_id.includes("$") && vod.vod_id !== vod_id) {
    vod.vod_id = vod_id;
  }
  let t2 = (/* @__PURE__ */ new Date()).getTime();
  console.log(`\u52A0\u8F7D\u4E8C\u7EA7\u754C\u9762${MY_URL}\u8017\u65F6:${t2 - t1}\u6BEB\u79D2`);
  try {
    vod = vodDeal(vod);
  } catch (e9) {
    console.log(`vodDeal\u53D1\u751F\u9519\u8BEF:${e9.message}`);
  }
  return JSON.stringify({ list: [vod] });
}
function get_tab_index(vod2) {
  let obj = {};
  vod2.vod_play_from.split("$$$").forEach((it3, index) => {
    obj[it3] = index;
  });
  return obj;
}
function vodDeal(vod2) {
  let vod_play_from2 = vod2.vod_play_from.split("$$$");
  let vod_play_url2 = vod2.vod_play_url.split("$$$");
  let tab_removed_list = vod_play_from2;
  let tab_ordered_list = vod_play_from2;
  let tab_renamed_list = vod_play_from2;
  let tab_list = vod_play_from2;
  let play_ordered_list = vod_play_url2;
  if (rule.tab_remove && rule.tab_remove.length > 0 || rule.tab_order && rule.tab_order.length > 0) {
    let tab_index_dict = get_tab_index(vod2);
    if (rule.tab_remove && rule.tab_remove.length > 0) {
      tab_removed_list = vod_play_from2.filter((it3) => !rule.tab_remove.includes(it3));
      tab_list = tab_removed_list;
    }
    if (rule.tab_order && rule.tab_order.length > 0) {
      let tab_order = rule.tab_order;
      tab_ordered_list = tab_removed_list.sort((a2, b2) => {
        return (tab_order.indexOf(a2) === -1 ? 9999 : tab_order.indexOf(a2)) - (tab_order.indexOf(b2) === -1 ? 9999 : tab_order.indexOf(b2));
      });
      tab_list = tab_ordered_list;
    }
    play_ordered_list = tab_list.map((it3) => vod_play_url2[tab_index_dict[it3]]);
  }
  if (rule.tab_rename && typeof rule.tab_rename === "object" & Object.keys(rule.tab_rename).length > 0) {
    tab_renamed_list = tab_list.map((it3) => rule.tab_rename[it3] || it3);
    tab_list = tab_renamed_list;
  }
  vod2.vod_play_from = tab_list.join("$$$");
  vod2.vod_play_url = play_ordered_list.join("$$$");
  return vod2;
}
function tellIsJx(url2) {
  try {
    let is_vip = !/\.(m3u8|mp4|m4a)$/.test(url2.split("?")[0]) && \u662F\u5426\u6B63\u7248(url2);
    return is_vip ? 1 : 0;
  } catch (e9) {
    return 1;
  }
}
function playParse(playObj) {
  fetch_params = JSON.parse(JSON.stringify(rule_fetch_params));
  MY_URL = playObj.url;
  var MY_FLAG = playObj.flag;
  if (!/http/.test(MY_URL)) {
    try {
      MY_URL = base64Decode(MY_URL);
    } catch (e9) {
    }
  }
  MY_URL = decodeURIComponent(MY_URL);
  var input = MY_URL;
  var flag = MY_FLAG;
  let common_play = { parse: SPECIAL_URL.test(input) || /^(push:)/.test(input) ? 0 : 1, url: input, flag, jx: tellIsJx(input) };
  let lazy_play;
  if (!rule.play_parse || !rule.lazy) {
    lazy_play = common_play;
  } else if (rule.play_parse && rule.lazy && typeof rule.lazy === "string") {
    try {
      let lazy_code = rule.lazy.trim();
      if (lazy_code.startsWith("js:")) {
        lazy_code = lazy_code.replace("js:", "").trim();
      }
      print("\u5F00\u59CB\u6267\u884Cjs\u514D\u55C5=>" + lazy_code);
      eval(lazy_code);
      lazy_play = typeof input === "object" ? input : { parse: SPECIAL_URL.test(input) || /^(push:)/.test(input) ? 0 : 1, jx: tellIsJx(input), url: input };
    } catch (e9) {
      print(`js\u514D\u55C5\u9519\u8BEF:${e9.message}`);
      lazy_play = common_play;
    }
  } else {
    lazy_play = common_play;
  }
  if (Array.isArray(rule.play_json) && rule.play_json.length > 0) {
    let web_url = lazy_play.url;
    for (let pjson of rule.play_json) {
      if (pjson.re && (pjson.re === "*" || web_url.match(new RegExp(pjson.re)))) {
        if (pjson.json && typeof pjson.json === "object") {
          let base_json = pjson.json;
          lazy_play = Object.assign(lazy_play, base_json);
          break;
        }
      }
    }
  } else if (rule.play_json && !Array.isArray(rule.play_json)) {
    let base_json = { jx: 1, parse: 1 };
    lazy_play = Object.assign(lazy_play, base_json);
  } else if (!rule.play_json) {
    let base_json = { jx: 0, parse: 1 };
    lazy_play = Object.assign(lazy_play, base_json);
  }
  console.log(JSON.stringify(lazy_play));
  return JSON.stringify(lazy_play);
}
function proxyParse(proxyObj) {
  var input = proxyObj.params;
  if (proxyObj.proxy_rule) {
    log("\u51C6\u5907\u6267\u884C\u672C\u5730\u4EE3\u7406\u89C4\u5219:\n" + proxyObj.proxy_rule);
    try {
      eval(proxyObj.proxy_rule);
      if (input && input !== proxyObj.params && Array.isArray(input) && input.length >= 3) {
        return input;
      } else {
        return [404, "text/plain", "Not Found"];
      }
    } catch (e9) {
      return [500, "text/plain", "\u4EE3\u7406\u89C4\u5219\u9519\u8BEF:" + e9.message];
    }
  } else {
    return [404, "text/plain", "Not Found"];
  }
}
function isVideoParse(isVideoObj) {
  var input = isVideoObj.url;
  if (!isVideoObj.t) {
    let re_matcher = new RegExp(isVideoObj.isVideo, "i");
    return re_matcher.test(input);
  } else {
    try {
      eval(isVideoObj.isVideo);
      if (typeof input === "boolean") {
        return input;
      } else {
        return false;
      }
    } catch (e9) {
      log(`\u6267\u884C\u55C5\u63A2\u89C4\u5219\u53D1\u751F\u9519\u8BEF:${e9.message}`);
      return false;
    }
  }
}
function getOriginalJs(js_code) {
  let current_match = /var rule|[\u4E00-\u9FA5]+|function|let |var |const |\(|\)|"|'/;
  if (current_match.test(js_code)) {
    return js_code;
  }
  let rsa_private_key = "MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQCqin/jUpqM6+fgYP/oMqj9zcdHMM0mEZXLeTyixIJWP53lzJV2N2E3OP6BBpUmq2O1a9aLnTIbADBaTulTNiOnVGoNG58umBnupnbmmF8iARbDp2mTzdMMeEgLdrfXS6Y3VvazKYALP8EhEQykQVarexR78vRq7ltY3quXx7cgI0ROfZz5Sw3UOLQJ+VoWmwIxu9AMEZLVzFDQN93hzuzs3tNyHK6xspBGB7zGbwCg+TKi0JeqPDrXxYUpAz1cQ/MO+Da0WgvkXnvrry8NQROHejdLVOAslgr6vYthH9bKbsGyNY3H+P12kcxo9RAcVveONnZbcMyxjtF5dWblaernAgMBAAECggEAGdEHlSEPFmAr5PKqKrtoi6tYDHXdyHKHC5tZy4YV+Pp+a6gxxAiUJejx1hRqBcWSPYeKne35BM9dgn5JofgjI5SKzVsuGL6bxl3ayAOu+xXRHWM9f0t8NHoM5fdd0zC3g88dX3fb01geY2QSVtcxSJpEOpNH3twgZe6naT2pgiq1S4okpkpldJPo5GYWGKMCHSLnKGyhwS76gF8bTPLoay9Jxk70uv6BDUMlA4ICENjmsYtd3oirWwLwYMEJbSFMlyJvB7hjOjR/4RpT4FPnlSsIpuRtkCYXD4jdhxGlvpXREw97UF2wwnEUnfgiZJ2FT/MWmvGGoaV/CfboLsLZuQKBgQDTNZdJrs8dbijynHZuuRwvXvwC03GDpEJO6c1tbZ1s9wjRyOZjBbQFRjDgFeWs9/T1aNBLUrgsQL9c9nzgUziXjr1Nmu52I0Mwxi13Km/q3mT+aQfdgNdu6ojsI5apQQHnN/9yMhF6sNHg63YOpH+b+1bGRCtr1XubuLlumKKscwKBgQDOtQ2lQjMtwsqJmyiyRLiUOChtvQ5XI7B2mhKCGi8kZ+WEAbNQcmThPesVzW+puER6D4Ar4hgsh9gCeuTaOzbRfZ+RLn3Aksu2WJEzfs6UrGvm6DU1INn0z/tPYRAwPX7sxoZZGxqML/z+/yQdf2DREoPdClcDa2Lmf1KpHdB+vQKBgBXFCVHz7a8n4pqXG/HvrIMJdEpKRwH9lUQS/zSPPtGzaLpOzchZFyQQBwuh1imM6Te+VPHeldMh3VeUpGxux39/m+160adlnRBS7O7CdgSsZZZ/dusS06HAFNraFDZf1/VgJTk9BeYygX+AZYu+0tReBKSs9BjKSVJUqPBIVUQXAoGBAJcZ7J6oVMcXxHxwqoAeEhtvLcaCU9BJK36XQ/5M67ceJ72mjJC6/plUbNukMAMNyyi62gO6I9exearecRpB/OGIhjNXm99Ar59dAM9228X8gGfryLFMkWcO/fNZzb6lxXmJ6b2LPY3KqpMwqRLTAU/zy+ax30eFoWdDHYa4X6e1AoGAfa8asVGOJ8GL9dlWufEeFkDEDKO9ww5GdnpN+wqLwePWqeJhWCHad7bge6SnlylJp5aZXl1+YaBTtOskC4Whq9TP2J+dNIgxsaF5EFZQJr8Xv+lY9lu0CruYOh9nTNF9x3nubxJgaSid/7yRPfAGnsJRiknB5bsrCvgsFQFjJVs=";
  let decode_content = "";
  function aes_decrypt(data) {
    let key2 = CryptoJS.enc.Hex.parse("686A64686E780A0A0A0A0A0A0A0A0A0A");
    let iv2 = CryptoJS.enc.Hex.parse("647A797964730A0A0A0A0A0A0A0A0A0A");
    let encrypted = CryptoJS.AES.decrypt({ ciphertext: CryptoJS.enc.Base64.parse(data) }, key2, { iv: iv2, mode: CryptoJS.mode.CBC, padding: CryptoJS.pad.Pkcs7 }).toString(CryptoJS.enc.Utf8);
    return encrypted;
  }
  let error_log = false;
  function logger(text) {
    if (error_log) {
      log(text);
    }
  }
  let decode_funcs = [(text) => {
    try {
      return ungzip(text);
    } catch (e9) {
      logger("\u975Egzip\u52A0\u5BC6");
      return "";
    }
  }, (text) => {
    try {
      return base64Decode(text);
    } catch (e9) {
      logger("\u975Eb64\u52A0\u5BC6");
      return "";
    }
  }, (text) => {
    try {
      return aes_decrypt(text);
    } catch (e9) {
      logger("\u975Eaes\u52A0\u5BC6");
      return "";
    }
  }, (text) => {
    try {
      return RSA.decode(text, rsa_private_key, null);
    } catch (e9) {
      logger("\u975Ersa\u52A0\u5BC6");
      return "";
    }
  }];
  let func_index = 0;
  while (!current_match.test(decode_content)) {
    decode_content = decode_funcs[func_index](js_code);
    func_index++;
    if (func_index >= decode_funcs.length) {
      break;
    }
  }
  return decode_content;
}
function runMain(main_func_code, arg) {
  let mainFunc = function() {
    return "";
  };
  try {
    eval(main_func_code + "\nmainFunc=main;");
    return mainFunc(arg);
  } catch (e9) {
    log(`\u6267\u884Cmain_funct\u53D1\u751F\u4E86\u9519\u8BEF:${e9.message}`);
    return "";
  }
}
function init(ext) {
  console.log("init");
  rule = {};
  rule_fetch_params = {};
  fetch_params = null;
  try {
    let muban = __default.getMubans();
    if (typeof ext == "object") {
      rule = ext;
    } else if (typeof ext == "string") {
      if (ext.startsWith("http") || ext.startsWith("file://")) {
        let query = getQuery(ext);
        let js = request(ext, { method: "GET" });
        if (js) {
          js = getOriginalJs(js);
          eval("(function(){" + js.replace("var rule", "rule") + "})()");
        }
        if (query.type === "url" && query.params) {
          rule.params = urljoin(ext, query.params);
        } else if (query.params) {
          rule.params = query.params;
        }
      } else {
        ext = getOriginalJs(ext);
        eval("(function(){" + ext.replace("var rule", "rule") + "})()");
      }
    } else {
      console.log(`\u89C4\u5219\u52A0\u8F7D\u5931\u8D25,\u4E0D\u652F\u6301\u7684\u89C4\u5219\u7C7B\u578B:${typeof ext}`);
      return;
    }
    rule.host = (rule.host || "").rstrip("/");
    HOST = rule.host;
    if (rule.hostJs) {
      console.log(`\u68C0\u6D4B\u5230hostJs,\u51C6\u5907\u6267\u884C...`);
      try {
        eval(rule.hostJs);
        rule.host = HOST.rstrip("/");
      } catch (e9) {
        console.log(`\u6267\u884C${rule.hostJs}\u83B7\u53D6host\u53D1\u751F\u9519\u8BEF:${e9.message}`);
      }
    }
    if (rule["\u6A21\u677F"] === "\u81EA\u52A8") {
      try {
        let host_headers = rule["headers"] || {};
        let host_html = getCode(HOST, { headers: host_headers });
        let match_muban = "";
        let muban_keys = Object.keys(muban).filter((it3) => !/默认|短视2|采集1/.test(it3));
        for (let muban_key of muban_keys) {
          try {
            let host_data = JSON.parse(home({}, host_html, muban[muban_key].class_parse));
            if (host_data.class && host_data.class.length > 0) {
              match_muban = muban_key;
              console.log(`\u81EA\u52A8\u5339\u914D\u6A21\u677F:\u3010${muban_key}\u3011`);
              break;
            }
          } catch (e9) {
            console.log(`\u81EA\u52A8\u5339\u914D\u6A21\u677F:\u3010${muban_key}\u3011\u9519\u8BEF:${e9.message}`);
          }
        }
        if (match_muban) {
          muban["\u81EA\u52A8"] = muban[match_muban];
          if (rule["\u6A21\u677F\u4FEE\u6539"] && rule["\u6A21\u677F\u4FEE\u6539"].startsWith("js:")) {
            eval(rule["\u6A21\u677F\u4FEE\u6539"].replace("js:", "").trim());
          }
        } else {
          delete rule["\u6A21\u677F"];
        }
      } catch (e9) {
        delete rule["\u6A21\u677F"];
      }
    }
    if (rule.\u6A21\u677F && muban.hasOwnProperty(rule.\u6A21\u677F)) {
      print("\u7EE7\u627F\u6A21\u677F:" + rule.\u6A21\u677F);
      rule = Object.assign(muban[rule.\u6A21\u677F], rule);
    }
    let rule_cate_excludes = (rule.cate_exclude || "").split("|").filter((it3) => it3.trim());
    let rule_tab_excludes = (rule.tab_exclude || "").split("|").filter((it3) => it3.trim());
    rule_cate_excludes = rule_cate_excludes.concat(CATE_EXCLUDE.split("|").filter((it3) => it3.trim()));
    rule_tab_excludes = rule_tab_excludes.concat(TAB_EXCLUDE.split("|").filter((it3) => it3.trim()));
    rule.cate_exclude = rule_cate_excludes.join("|");
    rule.tab_exclude = rule_tab_excludes.join("|");
    rule.\u7C7B\u578B = rule.\u7C7B\u578B || "\u5F71\u89C6";
    rule.url = rule.url || "";
    rule.double = rule.double || false;
    rule.homeUrl = rule.homeUrl || "";
    rule.detailUrl = rule.detailUrl || "";
    rule.searchUrl = rule.searchUrl || "";
    rule.homeUrl = rule.host && rule.homeUrl ? urljoin(rule.host, rule.homeUrl) : rule.homeUrl || rule.host;
    rule.homeUrl = Eh.jinja2(rule.homeUrl, { rule });
    rule.detailUrl = rule.host && rule.detailUrl ? urljoin(rule.host, rule.detailUrl) : rule.detailUrl;
    rule.\u4E8C\u7EA7\u8BBF\u95EE\u524D = rule.\u4E8C\u7EA7\u8BBF\u95EE\u524D || "";
    if (rule.url.includes("[") && rule.url.includes("]")) {
      let u1 = rule.url.split("[")[0];
      let u2 = rule.url.split("[")[1].split("]")[0];
      rule.url = rule.host && rule.url ? urljoin(rule.host, u1) + "[" + urljoin(rule.host, u2) + "]" : rule.url;
    } else {
      rule.url = rule.host && rule.url ? urljoin(rule.host, rule.url) : rule.url;
    }
    if (rule.searchUrl.includes("[") && rule.searchUrl.includes("]") && !rule.searchUrl.includes("#")) {
      let u1 = rule.searchUrl.split("[")[0];
      let u2 = rule.searchUrl.split("[")[1].split("]")[0];
      rule.searchUrl = rule.host && rule.searchUrl ? urljoin(rule.host, u1) + "[" + urljoin(rule.host, u2) + "]" : rule.searchUrl;
    } else {
      rule.searchUrl = rule.host && rule.searchUrl ? urljoin(rule.host, rule.searchUrl) : rule.searchUrl;
    }
    rule.timeout = rule.timeout || 5e3;
    rule.encoding = rule.\u7F16\u7801 || rule.encoding || "utf-8";
    rule.search_encoding = rule.\u641C\u7D22\u7F16\u7801 || rule.search_encoding || "";
    rule.\u56FE\u7247\u6765\u6E90 = rule.\u56FE\u7247\u6765\u6E90 || "";
    rule.\u56FE\u7247\u66FF\u6362 = rule.\u56FE\u7247\u66FF\u6362 || "";
    rule.play_json = rule.hasOwnProperty("play_json") ? rule.play_json : [];
    rule.pagecount = rule.hasOwnProperty("pagecount") ? rule.pagecount : {};
    rule.proxy_rule = rule.hasOwnProperty("proxy_rule") ? rule.proxy_rule : "";
    if (!rule.hasOwnProperty("sniffer")) {
      rule.sniffer = false;
    }
    rule.sniffer = rule.hasOwnProperty("sniffer") ? rule.sniffer : "";
    rule.sniffer = !!(rule.sniffer && rule.sniffer !== "0" && rule.sniffer !== "false");
    rule.isVideo = rule.hasOwnProperty("isVideo") ? rule.isVideo : "";
    if (rule.sniffer && !rule.isVideo) {
      rule.isVideo = "http((?!http).){12,}?\\.(m3u8|mp4|flv|avi|mkv|rm|wmv|mpg|m4a|mp3)\\?.*|http((?!http).){12,}\\.(m3u8|mp4|flv|avi|mkv|rm|wmv|mpg|m4a|mp3)|http((?!http).)*?video/tos*|http((?!http).)*?obj/tos*";
    }
    rule.tab_remove = rule.hasOwnProperty("tab_remove") ? rule.tab_remove : [];
    rule.tab_order = rule.hasOwnProperty("tab_order") ? rule.tab_order : [];
    rule.tab_rename = rule.hasOwnProperty("tab_rename") ? rule.tab_rename : {};
    if (rule.headers && typeof rule.headers === "object") {
      try {
        let header_keys = Object.keys(rule.headers);
        for (let k of header_keys) {
          if (k.toLowerCase() === "user-agent") {
            let v = rule.headers[k];
            console.log(v);
            if (["MOBILE_UA", "PC_UA", "UC_UA", "IOS_UA", "UA"].includes(v)) {
              rule.headers[k] = eval(v);
            }
          } else if (k.toLowerCase() === "cookie") {
            let v3 = rule.headers[k];
            if (v3 && v3.startsWith("http")) {
              console.log(v3);
              try {
                v3 = fetch(v3);
                console.log(v3);
                rule.headers[k] = v3;
              } catch (e9) {
                console.log(`\u4ECE${v3}\u83B7\u53D6cookie\u53D1\u751F\u9519\u8BEF:${e9.message}`);
              }
            }
          }
        }
      } catch (e9) {
        console.log(`\u5904\u7406headers\u53D1\u751F\u9519\u8BEF:${e9.message}`);
      }
    }
    rule_fetch_params = { headers: rule.headers || false, timeout: rule.timeout, encoding: rule.encoding };
    oheaders = rule.headers || {};
    RKEY = typeof key !== "undefined" && key ? key : "drpy_" + (rule.title || rule.host);
    pre();
    init_test();
  } catch (e9) {
    console.log(`init_test\u53D1\u751F\u9519\u8BEF:${e9.message}`);
  }
}
var homeHtmlCache = void 0;
function home(filter, home_html, class_parse) {
  console.log("home");
  home_html = home_html || "";
  class_parse = class_parse || "";
  if (typeof rule.filter === "string" && rule.filter.trim().length > 0) {
    try {
      let filter_json = ungzip(rule.filter.trim());
      rule.filter = JSON.parse(filter_json);
    } catch (e9) {
      rule.filter = {};
    }
  }
  let homeObj2 = { filter: rule.filter || false, MY_URL: rule.homeUrl, class_name: rule.class_name || "", class_url: rule.class_url || "", class_parse: class_parse || rule.class_parse || "", cate_exclude: rule.cate_exclude, home_html };
  return homeParse(homeObj2);
}
function homeVod(params) {
  console.log("homeVod");
  let homeVodObj2 = { "\u63A8\u8350": rule.\u63A8\u8350, double: rule.double, homeUrl: rule.homeUrl, detailUrl: rule.detailUrl };
  return homeVodParse(homeVodObj2);
}
function category(tid, pg, filter, extend) {
  let cateObj2 = { url: rule.url, "\u4E00\u7EA7": rule.\u4E00\u7EA7, tid, pg: parseInt(pg), filter, extend };
  return categoryParse(cateObj2);
}
function detail(vod_url) {
  let orId2 = vod_url;
  let fyclass2 = "";
  log("orId:" + orId2);
  if (vod_url.indexOf("$") > -1) {
    let tmp = vod_url.split("$");
    fyclass2 = tmp[0];
    vod_url = tmp[1];
  }
  let detailUrl2 = vod_url.split("@@")[0];
  let url2;
  if (!detailUrl2.startsWith("http") && !detailUrl2.includes("/")) {
    url2 = rule.detailUrl.replaceAll("fyid", detailUrl2).replaceAll("fyclass", fyclass2);
  } else if (detailUrl2.includes("/")) {
    url2 = urljoin(rule.homeUrl, detailUrl2);
  } else {
    url2 = detailUrl2;
  }
  let detailObj2 = { orId: orId2, url: url2, "\u4E8C\u7EA7": rule.\u4E8C\u7EA7, "\u4E8C\u7EA7\u8BBF\u95EE\u524D": rule.\u4E8C\u7EA7\u8BBF\u95EE\u524D, detailUrl: detailUrl2, fyclass: fyclass2, tab_exclude: rule.tab_exclude };
  return detailParse(detailObj2);
}
function play(flag2, id, flags) {
  let playObj2 = { url: id, flag: flag2, flags };
  return playParse(playObj2);
}
function search(wd, quick, pg) {
  if (rule.search_encoding) {
    if (rule.search_encoding.toLowerCase() !== "utf-8") {
      wd = encodeStr(wd, rule.search_encoding);
    }
  } else if (rule.encoding && rule.encoding.toLowerCase() !== "utf-8") {
    wd = encodeStr(wd, rule.encoding);
  }
  let searchObj2 = { searchUrl: rule.searchUrl, "\u641C\u7D22": rule.\u641C\u7D22, wd, pg: pg || 1, quick };
  return searchParse(searchObj2);
}
function proxy(params) {
  if (rule.proxy_rule && rule.proxy_rule.trim()) {
    rule.proxy_rule = rule.proxy_rule.trim();
  }
  if (rule.proxy_rule.startsWith("js:")) {
    rule.proxy_rule = rule.proxy_rule.replace("js:", "");
  }
  let proxyObj2 = { params, proxy_rule: rule.proxy_rule };
  return proxyParse(proxyObj2);
}
function sniffer() {
  let enable_sniffer = rule.sniffer || false;
  if (enable_sniffer) {
    log("\u5F00\u59CB\u6267\u884C\u8F85\u52A9\u55C5\u63A2\u4EE3\u7406\u89C4\u5219...");
  }
  return enable_sniffer;
}
function isVideo(url2) {
  let t3 = 0;
  let is_video;
  if (rule.isVideo && rule.isVideo.trim()) {
    is_video = rule.isVideo.trim();
  }
  if (is_video.startsWith("js:")) {
    is_video = is_video.replace("js:", "");
    t3 = 1;
  }
  let isVideoObj2 = { url: url2, isVideo: is_video, t: t3 };
  let result = isVideoParse(isVideoObj2);
  if (result) {
    log("\u6210\u529F\u6267\u884C\u8F85\u52A9\u55C5\u63A2\u89C4\u5219\u5E76\u68C0\u6D4B\u5230\u89C6\u9891\u5730\u5740:\n" + rule.isVideo);
  }
  return result;
}
function getRule(key2) {
  return key2 ? rule[key2] || "" : rule;
}
function DRPY() {
  return { runMain, getRule, init, home, homeVod, category, detail, play, search, proxy, sniffer, isVideo, fixAdM3u8Ai };
}
var drpy2_min_default = { runMain, getRule, init, home, homeVod, category, detail, play, search, proxy, sniffer, isVideo, fixAdM3u8Ai, DRPY };

// lib/entry.mjs
var entry_default = drpy2_min_exports;
var DRPY2 = drpy2_min_exports;
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  DRPY
});
/** @preserve
	(c) 2012 by Cédric Mesnil. All rights reserved.

	Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

	    - Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.
	    - Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.

	THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
	*/
/** @preserve
 * Counter block mode compatible with  Dr Brian Gladman fileenc.c
 * derived from CryptoJS.mode.CTR
 * Jan Hruby jhruby.web@gmail.com
 */
