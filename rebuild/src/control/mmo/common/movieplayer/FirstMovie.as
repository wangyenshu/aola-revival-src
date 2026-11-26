package mmo.common.movieplayer
{
   import mmo.common.shareobject.LocalStore;
   import mmo.common.user.UserInfo;
   import mmo.interfaces.callback.FunCallInfo;

   /**
    * REVIVAL. The later common library's FirstMovie: an activity's film the first time only (the
    * player's own LocalStore key); true when it plays (the call comes at its end).
    */
   public class FirstMovie
   {
      public static function playIfFirst(key:String, url:String, cls:String, callBack:FunCallInfo = null, autoClose:Boolean = true, needChangeLayer:Boolean = true):Boolean
      {
         if (Boolean(LocalStore.getValue(key, UserInfo.userName))) return false;
         LocalStore.setValue(key, true, UserInfo.userName);
         MovieHelper.playMovie(url, cls, callBack, autoClose, needChangeLayer);
         return true;
      }
   }
}
