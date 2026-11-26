package mmo.common.shareobject
{
   import mmo.common.user.UserInfo;

   /**
    * REVIVAL. The later common library's LocalStore, which adds getAndSetFlag (a flag of the player's,
    * true when it was set already; set now) to the 2013 one: the later panels that ask it have their
    * LocalStore renamed to this (艾恩's 进化); getValue and setValue go to the 2013 class.
    */
   public class LaterLocalStore
   {
      public static function getValue(key:Object, user:String = null):Object
      {
         return LocalStore.getValue(key, user);
      }

      public static function setValue(key:Object, value:Object, user:String = null):void
      {
         LocalStore.setValue(key, value, user);
      }

      public static function getFlag(key:String):Boolean
      {
         return Boolean(LocalStore.getValue("flag_" + key, UserInfo.userName));
      }

      public static function getAndSetFlag(key:String, weekly:Boolean = false):Boolean
      {
         if (getFlag(key)) return true;
         LocalStore.setValue("flag_" + key, 1, UserInfo.userName);
         return false;
      }
   }
}
