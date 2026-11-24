package mmo.play.player.movable
{
   import flash.display.Sprite;

   /**
    * REBUILT. The 2013 engine's base of what moves in a scene, between Sprite and PlayerBase. It
    * does nothing of its own here (PlayerBase moves), but the modules of 2012 that extend the
    * scene's players (命运玩偶's dolls and follower, ScenePetAvatar and ScenePlayer) name it among
    * their class's ancestors and do not load without it.
    */
   public class Movable extends Sprite
   {
   }
}
