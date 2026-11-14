package mmo.petfightnew
{
   import com.greensock.TweenLite;
   import flash.display.DisplayObject;
   import flash.display.FrameLabel;
   import flash.display.MovieClip;
   import flash.display.Sprite;
   import flash.events.TimerEvent;
   import flash.system.ApplicationDomain;
   import flash.utils.Timer;
   import flash.utils.getDefinitionByName;
   import mmo.loader.scheduler.ResScheduler;
   import mmo.revival.RDef;
   import mmo.revival.RLog;

   /**
    * REBUILT. One 亚比 on the battle screen, played as the battle sprites are made:
    * fightassets/pet<race>.swf holds mmo.petfight.pet<race>_1 (facing the
    * viewer, for the far side: the wild 亚比) and _2 (seen from behind, for the
    * near side: mine); frame 1 stands, 2 is hurt, 4 attacks (physical and special skills alike)
    * and 6 plays a status skill; 3 and 5 are empty in nearly every sprite (a few early ones have
    * five frames, 3, 4 and 5 the three moves). The battle screen of the game takes them so
    * (PetActionFrame: a physical or special skill plays the first of 4, 9 and 3 that holds a
    * picture, a status skill the first of 6 and 5); here, a sprite with neither plays the other.
    * The frame's child "mc" (or its only child) plays the move; its labels "att", "eff" (start the
    * skill effect), "move" with p1–p4 (step towards the other side: +320,+90 from the far side,
    * -340,-100 from the near side, and back) drive the rest. A 亚比 without a battle sprite stands
    * in as its large icon (peticon<race>_L).
    */
   public class FightPetView extends Sprite
   {
      private var raceId:int;
      /** The far side: the sprite faces the viewer (_1); the near side shows its back (_2). */
      private var front:Boolean;
      private var mc:MovieClip;
      private var still:DisplayObject;
      private var guard:Timer;

      public function FightPetView(raceId:int, front:Boolean)
      {
         super();
         this.raceId = raceId;
         this.front = front;
         mouseEnabled = mouseChildren = false;
      }

      public function get race():int
      {
         return raceId;
      }

      /**
       * Load the battle sprite; onReady() either way. The 亚比 one could not get
       * in 2012 (迅猛龙 400 …) have no back view (_2) in their file: the front
       * one (_1) mirrored stands in for it. The file is asked for without a
       * class name, as ResScheduler stops with an error (and never calls back)
       * when a named class is missing from it.
       */
      public function load(onReady:Function):void
      {
         var base:String = "mmo.petfight.pet" + raceId;
         var cls:String = base + (front ? "_1" : "_2");
         var make:Function = function(... a):void
         {
            var dom:ApplicationDomain = ApplicationDomain.currentDomain;
            var pick:String = RDef.has(cls) ? cls : RDef.has(base + "_1") ? base + "_1" : RDef.has(base + "_2") ? base + "_2" : null;
            if (pick != null)
            {
               var C:Class = RDef.get(pick);
               mc = new C() as MovieClip;
               if (mc != null)
               {
                  // A sprite of the other side turned round: facing the other way.
                  if (pick != cls) mc.scaleX = -1;
                  addChild(mc);
                  mc.gotoAndStop(1);
                  onReady();
                  return;
               }
            }
            useIcon(onReady);
         };
         if (RDef.has(cls)) make();
         // A 亚比 of a mod (docs/MODDING.md) has no file of the game: its sprite or its icon.
         else if (raceId >= 900001 && raceId <= 999999) make();
         else ResScheduler.getResource("fightassets/pet" + raceId, make, "", function(e:* = null):void
         {
            RLog.log("fight: no battle sprite for 亚比 " + raceId);
            useIcon(onReady);
         });
      }

      private function useIcon(onReady:Function):void
      {
         var cls:String = "mmo.pet.peticon" + raceId + "_L";
         var put:Function = function(... a):void
         {
            if (RDef.has(cls))
            {
               var C:Class = RDef.get(cls);
               still = new C() as DisplayObject;
               var b:Object = still.getBounds(still);
               var k:Number = Math.min(1.4, 150 / Math.max(1, b.height));
               still.scaleX = k;
               still.scaleY = k;
               still.x = -(b.left + b.width / 2) * k;
               still.y = -b.bottom * k;
               addChild(still);
            }
            onReady();
         };
         if (RDef.has(cls)) put();
         else ResScheduler.getResource("peticon/peticon" + raceId, put, cls, function(e:* = null):void { onReady(); });
      }

      public function normal():void
      {
         if (mc) mc.gotoAndStop(1);
      }

      /** The frames a skill's move is looked for in, by kind (0 physical, 1 special, 2 status). */
      private static const ATTACK_FRAMES:Array = [[4, 9, 3], [4, 9, 3], [6, 5]];

      /** The clip of the frame mc stands at: its "mc", else its only child. */
      private function actionClip():MovieClip
      {
         var inner:MovieClip = mc.getChildByName("mc") as MovieClip;
         if (inner == null && mc.numChildren > 0) inner = mc.getChildAt(0) as MovieClip;
         return inner;
      }

      /** Go to the frame of a skill's move: the first of its kind's that holds one, else the other kind's; 0 if none. */
      private function attackFrame(kind:int):int
      {
         var own:Array = ATTACK_FRAMES[kind] || ATTACK_FRAMES[0];
         var tried:Array = own.concat(own == ATTACK_FRAMES[2] ? ATTACK_FRAMES[0] : ATTACK_FRAMES[2]);
         for each (var f:int in tried)
         {
            if (f > mc.totalFrames) continue;
            mc.gotoAndStop(f);
            if (actionClip() != null) return f;
         }
         return 0;
      }

      /** kind: 0 physical, 1 special, 2 status. onEffect when the skill effect should start, onDone at the end. */
      public function attack(kind:int, onEffect:Function, onDone:Function, onShake:Function = null):void
      {
         var once:Object = {eff: false, done: false};
         var fireEffect:Function = function():void
         {
            if (once.eff) return;
            once.eff = true;
            onEffect();
         };
         var finish:Function = function():void
         {
            if (once.done) return;
            once.done = true;
            stopGuard();
            fireEffect();
            normal();
            onDone();
         };
         startGuard(4000, finish);
         var inner:MovieClip = mc != null && mc.totalFrames >= 3 && attackFrame(kind) > 0 ? actionClip() : null;
         if (inner == null)
         {
            // A still picture: a short hop towards the other side.
            normal();
            var self:FightPetView = this;
            var dx:int = front ? 40 : -40;
            var x0:Number = x;
            TweenLite.to(self, 0.15, {x: x0 + dx, onComplete: function():void
            {
               fireEffect();
               TweenLite.to(self, 0.2, {x: x0, onComplete: finish});
            }});
            return;
         }
         var scripts:Object = {};
         var at:Function = function(f:int, fn:Function):void
         {
            if (f < 1) return;
            (scripts[f] ||= []).push(fn);
         };
         var labels:Array = inner.currentLabels;
         var moving:Boolean = false;
         for each (var l:FrameLabel in labels)
         {
            // "eff " in a few early sprites.
            var name:String = l.name.replace(/\s+/g, "");
            if (name == "eff") at(l.frame, fireEffect);
            else if (name == "move") moving = true;
            // The screen shakes there, for the skills that do (the later onStartShEff).
            else if (name == "shake" && onShake != null) at(l.frame, onShake);
         }
         if (moving)
         {
            var p1:int = labelFrame("p1", labels), p2:int = labelFrame("p2", labels);
            var p3:int = labelFrame("p3", labels), p4:int = labelFrame("p4", labels);
            at(p1, function():void { step(inner, p2 - p1, true); });
            at(p3, function():void { step(inner, p4 - p3, false); });
         }
         at(inner.totalFrames, function():void { inner.stop(); finish(); });
         for (var f:String in scripts) setFns(inner, int(f) - 1, scripts[f] as Array);
         inner.gotoAndPlay(1);
      }

      /** addFrameScript with a closure per frame (AS3 closures share loop variables). */
      private static function setFns(inner:MovieClip, index:int, list:Array):void
      {
         inner.addFrameScript(index, function():void
         {
            for each (var fn:Function in list) fn();
         });
      }

      private function step(inner:MovieClip, frames:int, towards:Boolean):void
      {
         var sx:int = front ? 320 : -340, sy:int = front ? 90 : -100;
         if (!towards)
         {
            sx = -sx;
            sy = -sy;
         }
         // Inside a mirrored sprite (a front view standing in for the back) left and right swap.
         if (mc != null && mc.scaleX < 0) sx = -sx;
         TweenLite.to(inner, Math.max(1, frames), {x: inner.x + sx, y: inner.y + sy, useFrames: true});
      }

      private static function labelFrame(name:String, labels:Array):int
      {
         for each (var l:FrameLabel in labels) if (l.name == name) return l.frame;
         return 0;
      }

      public function hurt(onDone:Function):void
      {
         var finished:Boolean = false;
         var finish:Function = function():void
         {
            if (finished) return;
            finished = true;
            stopGuard();
            normal();
            onDone();
         };
         startGuard(2500, finish);
         if (mc == null || mc.totalFrames < 2)
         {
            var me:FightPetView = this;
            var hx:Number = x;
            TweenLite.to(me, 0.05, {x: hx + 8, onComplete: function():void
            {
               TweenLite.to(me, 0.1, {x: hx - 8, onComplete: function():void
               {
                  TweenLite.to(me, 0.05, {x: hx, onComplete: finish});
               }});
            }});
            return;
         }
         mc.addFrameScript(1, function():void
         {
            mc.addFrameScript(1, null);
            var inner:MovieClip = actionClip();
            if (inner == null || inner.totalFrames < 2)
            {
               TweenLite.delayedCall(0.5, finish);
               return;
            }
            inner.addFrameScript(inner.totalFrames - 1, function():void { inner.stop(); finish(); });
            inner.gotoAndPlay(1);
         });
         mc.gotoAndStop(2);
      }

      /** It fell (its 倒下 played or playing). */
      public var fallen:Boolean;

      /**
       * 倒下: the later battle screen's McPetDie (pet/petfightnew_res, loaded with the battle): its
       * movie at the 亚比's feet, the 亚比 shrinking to a fifth over 6 frames from its 5th and gone;
       * onDone at the movie's end. Without the movie (not loaded), the 亚比 fades away.
       */
      public function faint(onDone:Function = null):void
      {
         if (fallen) return;
         fallen = true;
         normal();
         var fx:MovieClip = RDef.make("mmo.petfightnew.McPetDie") as MovieClip;
         var body:DisplayObject = mc != null ? mc : still;
         if (fx == null || body == null)
         {
            TweenLite.to(this, 0.6, {alpha: 0, y: y + 10, onComplete: onDone});
            return;
         }
         addChildAt(fx, 0);
         fx.addFrameScript(4, function():void
         {
            fx.addFrameScript(4, null);
            TweenLite.to(body, 6, {scaleX: body.scaleX * 0.2, scaleY: body.scaleY * 0.2, useFrames: true, onComplete: function():void { body.visible = false; }});
         }, fx.totalFrames - 1, function():void
         {
            fx.stop();
            if (fx.parent) fx.parent.removeChild(fx);
            body.visible = false;
            if (onDone != null) onDone();
         });
         fx.gotoAndPlay(1);
      }

      private function startGuard(ms:int, fn:Function):void
      {
         stopGuard();
         guard = new Timer(ms, 1);
         guard.addEventListener(TimerEvent.TIMER_COMPLETE, function(e:TimerEvent):void { fn(); });
         guard.start();
      }

      private function stopGuard():void
      {
         if (guard) guard.stop();
         guard = null;
      }

      public function dispose():void
      {
         stopGuard();
         TweenLite.killTweensOf(this);
         if (mc) mc.stop();
         if (parent) parent.removeChild(this);
      }
   }
}
