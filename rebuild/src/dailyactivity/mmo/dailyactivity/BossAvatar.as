package mmo.dailyactivity
{
   import flash.events.MouseEvent;
   import flash.text.TextField;
   import mmo.interfaces.material.clothes.AvatarInfo;
   import mmo.revival.RPetClothes;
   import mmo.play.player.sceneplayer.ScenePlayer;

   /**
    * A 守护者 standing in its scene: a scene player dressed in the 亚比's
    * scene "clothes" (PetClothesMap, as the era viparena ArenaPetGenerator
    * dresses its bosses; the 2013 boss pictures dailyactivity/dailyboss<id>
    * are lost). A click asks which of its forms to fight (BossPanel). It is drawn larger than a
    * player (SIZE), as the 守护者 pictures beside it stand (鬼王 by 影刃 in 地府).
    */
   public class BossAvatar extends ScenePlayer
   {
      private static const SIZE:Number = 1.8;

      public var boss:Object;
      /** Its own name (one of a pair), or null. */
      public var label:String;
      private var onPick:Function;

      /** label: its name plate, else the boss's tip or its name (one of a pair of bosses: its own name). */
      public function BossAvatar(boss:Object, view:int, onPick:Function, label:String = null)
      {
         super("guardian_" + boss.scene + "_" + boss.part + (label ? "_" + view : ""));
         name = "guardian_" + boss.part;
         this.boss = boss;
         this.label = label;
         this.onPick = onPick;
         // (The 亚比 after the 2013 tables, 奥弗 and 赫提 …, in their later clothes: RPetClothes.)
         var clothes:int = RPetClothes.of(view);
         if (clothes == 0) clothes = 20060;
         var info:AvatarInfo = new AvatarInfo();
         info.setAvatarInfoWithString(String(clothes));
         setAvatar(info);
         // (The avatar service turns its own picture round as it walks: the whole is drawn larger,
         // its name plate kept at the size of the others.)
         scaleX = scaleY = SIZE;
         // (After the name is set: setNickName puts its plate back to the scale of 1.)
         try { setNickName(label || boss.tip || boss.name); } catch (e:Error) {}
         for (var i:int = 0; i < numChildren; i++)
         {
            var t:TextField = getChildAt(i) as TextField;
            if (t == null) continue;
            t.scaleX = t.scaleY = 1 / SIZE;
            t.x = -t.width / 2;
         }
         buttonMode = true;
      }

      override protected function onClickPlayer(e:MouseEvent):void
      {
         e.stopPropagation();
         if (onPick != null) onPick(boss);
      }
   }
}
