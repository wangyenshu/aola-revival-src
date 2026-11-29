package mmo.play.activity.helper
{
   import mmo.common.user.UserInfo;

   /**
    * LATER (2014): the later engine's name of the player as others see it. 复活神武月's 祈福 wall
    * (activity140829/relivegodforcemoon) puts the player's own words on it with it. The 2013 奥拉 has one
    * name: UserInfo.userName.
    */
   public class NickName_Helper
   {
      public static function getNickName():String
      {
         return UserInfo.userName;
      }
   }
}
