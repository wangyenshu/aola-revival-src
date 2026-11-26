package com.adobe.utils
{
   /**
    * REVIVAL. The later util library's StringUtil, which adds isNullOrEmpty and splitToIntArray to the
    * 2013 one: the later panels that ask them have their StringUtil renamed to this (艾恩's 进化,
    * 圣域剑邸); the 2013 methods go to the 2013 class.
    */
   public class LaterStringUtil
   {
      public static function isNullOrEmpty(s:String):Boolean
      {
         return s == null || s == "";
      }

      public static function splitToIntArray(s:String, sep:String = ","):Array
      {
         if (isNullOrEmpty(s)) return [];
         var out:Array = [];
         for each (var p:String in s.split(sep)) out.push(int(p));
         return out;
      }

      public static function split(s:String, sep:String = ","):Array
      {
         return isNullOrEmpty(s) ? [] : s.split(sep);
      }

      public static function beginsWith(a:String, b:String):Boolean { return StringUtil.beginsWith(a, b); }
      public static function endsWith(a:String, b:String):Boolean { return StringUtil.endsWith(a, b); }
      public static function trim(s:String):String { return StringUtil.trim(s); }
      public static function ltrim(s:String):String { return StringUtil.ltrim(s); }
      public static function rtrim(s:String):String { return StringUtil.rtrim(s); }
      public static function replace(s:String, a:String, b:String):String { return StringUtil.replace(s, a, b); }
      public static function remove(s:String, a:String):String { return StringUtil.remove(s, a); }
      public static function stringsAreEqual(a:String, b:String, caseSensitive:Boolean):Boolean { return StringUtil.stringsAreEqual(a, b, caseSensitive); }
   }
}
