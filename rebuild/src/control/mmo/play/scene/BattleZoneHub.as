package mmo.play.scene
{
   import flash.display.Sprite;
   import mmo.loader.layer.LayerManager;
   import mmo.revival.RUI;

   /**
    * REBUILT stand-in for the lost January 2013 战斗星域 (scene
    * spacetimechallenge, 银河冠军擂台): game/ only has its 2025 rework, of
    * another look and with other doors, which the 2013 engine cannot run.
    * Going there (the map's 战斗星域, the 星战空间 doors of 试炼平台 and 挑战平台)
    * offers the rooms of the area in the January 2013 config.xml instead:
    * 试炼平台, 挑战平台, 亚比精英赛场, 时空隧道 and 堡垒外沿, the way to
    * 黑星堡垒 (模拟空间, fightlab, is entered through 模拟对战's panels,
    * virtualfight, which set its floor first: 挑战平台's 裁判 offers them,
    * ScenePatches; it is left out here); and 王者之域 of
    * the November 2013 config, whose 星战空间 door comes back here, and
    * 星辉圣战场 of May 2014 (its 天空竞技场 door too), and 神宠殿堂 of the November 2013 config (王者之域's
    * door to it goes there itself). The 道馆 of 幻灵之域 (their copies' way out names the later 训练师广场,
    * spacetimechallenge12) offer the six 道馆 the same way (showGyms).
    */
   public class BattleZoneHub extends Sprite
   {
      public static const SCENE:String = "spacetimechallenge";
      public static const GYM_SCENE:String = "spacetimechallenge12";
      private static const ROOMS:Array = [
         ["spacetimechallenge2", "试炼平台"], ["spacetimechallenge3", "挑战平台"], ["outstandingyabiarena", "亚比精英赛场"],
         ["spacetime", "时空隧道"], ["arenaexterior", "堡垒外沿"], ["spacetimechallenge4", "王者之域"],
         ["spacetimechallenge10", "星辉圣战场"], ["spacetimechallenge5", "神宠殿堂"]
      ];
      private static const GYMS:Array = [
         ["huanyan", "炼火道馆"], ["huanlei", "惊雷道馆"], ["huanliu", "御水道馆"], ["huanming", "命运道馆"],
         ["huanguang", "光明道馆"], ["huanfinal", "终极道馆"]
      ];
      private static var current:BattleZoneHub;

      public static function show():void
      {
         open(new BattleZoneHub("战斗星域", ROOMS));
      }

      public static function showGyms():void
      {
         open(new BattleZoneHub("幻灵之域", GYMS));
      }

      private static function open(hub:BattleZoneHub):void
      {
         if (current != null && current.parent != null) current.parent.removeChild(current);
         current = hub;
         LayerManager.getBaseTop().addChild(current);
      }

      public function BattleZoneHub(title:String, rooms:Array)
      {
         super();
         name = "battleZoneHub";
         var W:int = 420;
         var H:int = 114 + Math.ceil(rooms.length / 2) * 46;
         addChild(RUI.dim(close));
         var box:Sprite = RUI.panel(W, H, title, close, "battleZoneClose");
         box.x = (960 - W) / 2;
         box.y = (560 - H) / 2 - 20;
         addChild(box);
         for (var i:int = 0; i < rooms.length; i++)
         {
            var b:Sprite = RUI.button(rooms[i][1], go(rooms[i][0]), 180, 34, 0x9FD8FF, 0x3A8FD8, "battleZone_" + rooms[i][0]);
            b.x = 20 + (i % 2) * 200;
            b.y = 56 + int(i / 2) * 46;
            box.addChild(b);
         }
      }

      private function go(scene:String):Function
      {
         return function():void
         {
            close();
            SceneManager.getInstance().loadScene(scene, "default");
         };
      }

      private function close():void
      {
         if (parent) parent.removeChild(this);
         if (current == this) current = null;
      }
   }
}
